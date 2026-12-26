import { NextResponse } from "next/server";
import {
  AGE_GATE_PROMPT,
  AGROCHEMICAL_SAFETY_NOTICE,
  BANNED_CHEMICAL_REPLY,
  DEFAULT_IMAGE_ANALYSIS_PROMPT,
  MEDICAL_EMERGENCY_REPLY,
  buildAgronomySystemInstruction,
  classifyAiRequest,
  countRecentClarifyingTurns,
  evaluateAiSafety,
  extractAiReplyAndMetadata,
  generateGeminiText,
  getRecentHistoryTurns,
  inferNigeriaAgroZone,
  isGeminiConfigured,
  normalizeFarmerExpertise,
  parseAiChatInput,
  persistAiProfileMetadata,
  persistChatExchange,
  resolveEscalationCard,
  retrieveAgronomyGrounding,
  verifyThreadOwnership,
  type AiChatInput,
  type AiClassification,
  type UserAiMemorySnapshot,
} from "@/lib/ai";
import {
  applyRateLimitHeaders,
  assertSameOrigin,
  enforceIpRateLimit,
  withNoStore,
  type RateLimitPolicy,
} from "@/lib/auth/security";
import { getAuthenticatedContext, refreshOrRotateSession } from "@/lib/auth/session";
import {
  getTodayIsoUtc,
  loadAiFarmContext,
  type AiFarmContext,
  type PendingCropLogCard,
} from "@/lib/crops";
import type { ExtractedAiMetadata } from "@/lib/ai/prompts";

const AI_CHAT_RATE_LIMIT: RateLimitPolicy = {
  scope: "ai-chat",
  maxRequests: 30,
  windowMs: 15 * 60 * 1000,
};

function buildPromptContext(
  input: AiChatInput,
  user: UserAiMemorySnapshot,
  farmContext: AiFarmContext,
  groundingSnippets: readonly string[],
) {
  const state = input.plotContext?.state ?? user.state ?? undefined;
  const lga = input.plotContext?.lga ?? user.lga ?? undefined;
  return {
    ...(input.plotContext?.cropName ? { cropName: input.plotContext.cropName } : {}),
    ...(input.plotContext?.daysSincePlanting !== undefined
      ? { daysSincePlanting: input.plotContext.daysSincePlanting }
      : {}),
    state,
    lga,
    agroZone: inferNigeriaAgroZone(state),
    expertise: normalizeFarmerExpertise(user.farmerExpertise),
    notedConcerns: user.notedConcerns,
    activePlots: farmContext.activePlotLines,
    recentLogs: farmContext.recentLogLines,
    groundingSnippets,
    todayIso: getTodayIsoUtc(),
  };
}

function buildPendingLogCard(
  metadata: ExtractedAiMetadata | undefined,
  farmContext: AiFarmContext,
): PendingCropLogCard | null {
  const draft = metadata?.proposed_crop_log;
  if (!draft) return null;

  const normalizedQuery = draft.plotName?.trim().toLowerCase() ?? "";
  const matchedPlot =
    (normalizedQuery
      ? farmContext.activePlots.find(
          (plot) =>
            plot.cropName.toLowerCase().includes(normalizedQuery) ||
            normalizedQuery.includes(plot.cropName.toLowerCase()) ||
            (plot.variety ? plot.variety.toLowerCase().includes(normalizedQuery) : false),
        )
      : undefined) ??
    (farmContext.activePlots.length === 1 ? farmContext.activePlots[0] : undefined);

  const isoDate =
    draft.loggedDate && /^\d{4}-\d{2}-\d{2}$/.test(draft.loggedDate)
      ? draft.loggedDate
      : getTodayIsoUtc();

  return {
    category: draft.category,
    summary: draft.summary,
    amountNgn: draft.amountNgn ?? null,
    quantity: draft.quantity ?? null,
    unit: draft.unit ?? null,
    loggedDate: isoDate,
    suggestedPlotId: matchedPlot?.id ?? null,
    suggestedPlotName: matchedPlot?.cropName ?? draft.plotName ?? null,
    status: "pending",
    savedLogId: null,
  };
}

function buildRoutingPayload(classification: AiClassification, selectedTier: "flash" | "long") {
  return {
    classifierModel: classification.classifierModel,
    complexity: classification.complexity,
    category: classification.category,
    selectedTier,
    source: classification.source,
    reason: classification.reason,
  };
}

function buildStoredUserMessage(input: AiChatInput): string {
  const effective = input.message || DEFAULT_IMAGE_ANALYSIS_PROMPT;
  return input.image ? `[Crop photo attached] ${effective}` : effective;
}

async function persistSafetyResponse(
  userId: string,
  input: AiChatInput,
  opts: {
    reply: string;
    blocked?: boolean;
    requiresAgeConfirmation?: boolean;
    safetyReason?: string;
    classification?: AiClassification;
  },
): Promise<NextResponse> {
  const saved = await persistChatExchange({
    userId,
    threadId: input.threadId,
    userMessage: buildStoredUserMessage(input),
    assistantReply: opts.reply,
    uploadedImage: input.image,
    classification: opts.classification,
    selectedTier: opts.classification ? "flash" : undefined,
    blocked: opts.blocked,
    requiresAgeConfirmation: opts.requiresAgeConfirmation,
    originalPrompt: opts.requiresAgeConfirmation
      ? input.message || DEFAULT_IMAGE_ANALYSIS_PROMPT
      : undefined,
    safetyReason: opts.safetyReason,
  });

  return NextResponse.json({
    ok: true,
    threadId: saved.threadId,
    threadTitle: saved.threadTitle,
    reply: opts.reply,
    ...(saved.imageUrl ? { imageUrl: saved.imageUrl } : {}),
    ...(opts.blocked ? { blocked: true, reason: opts.safetyReason } : {}),
    ...(opts.requiresAgeConfirmation ? { requiresAgeConfirmation: true } : {}),
    ...(opts.classification ? { routing: buildRoutingPayload(opts.classification, "flash") } : {}),
  });
}

async function checkClassifiedSafety(
  userId: string,
  input: AiChatInput,
  classification: AiClassification,
): Promise<NextResponse | null> {
  if (classification.safetyFlag === "medical_emergency") {
    return persistSafetyResponse(userId, input, {
      reply: MEDICAL_EMERGENCY_REPLY,
      blocked: true,
      safetyReason: "medical_emergency",
      classification,
    });
  }
  if (classification.safetyFlag === "banned_chemical") {
    return persistSafetyResponse(userId, input, {
      reply: BANNED_CHEMICAL_REPLY,
      blocked: true,
      safetyReason: "banned_chemical",
      classification,
    });
  }
  if (classification.safetyFlag === "agrochemical_18plus" && !input.ageConfirmed18Plus) {
    return persistSafetyResponse(userId, input, {
      reply: AGE_GATE_PROMPT,
      requiresAgeConfirmation: true,
      classification,
    });
  }
  return null;
}

async function handleClassifiedTurn(
  input: AiChatInput,
  user: UserAiMemorySnapshot,
  initialSafetyNotice?: string,
): Promise<NextResponse> {
  if (!isGeminiConfigured()) {
    return NextResponse.json(
      { ok: false, error: "AI service is not configured right now." },
      { status: 503 },
    );
  }

  const effectiveMessage = input.message || DEFAULT_IMAGE_ANALYSIS_PROMPT;
  const farmContext = await loadAiFarmContext(user.id);
  const state = input.plotContext?.state ?? user.state ?? undefined;
  const lga = input.plotContext?.lga ?? user.lga ?? undefined;
  const agroZone = inferNigeriaAgroZone(state);
  const cropHint = input.plotContext?.cropName ?? farmContext.activePlots[0]?.cropName;
  const grounding = retrieveAgronomyGrounding({
    query: effectiveMessage,
    cropName: cropHint,
    agroZone,
  });
  const promptContext = buildPromptContext(input, user, farmContext, grounding.snippets);
  const classification = await classifyAiRequest(effectiveMessage, {
    state,
    lga,
    cropName: cropHint,
  });

  const classifiedBlock = await checkClassifiedSafety(user.id, input, classification);
  if (classifiedBlock) return classifiedBlock;

  const safetyNotice =
    initialSafetyNotice ??
    (classification.safetyFlag === "agrochemical_18plus" ? AGROCHEMICAL_SAFETY_NOTICE : undefined);
  // Route multimodal crop photos to the long/vision tier per gemini-agronomy-ai skill.
  const selectedTier = input.image
    ? "long"
    : input.tier === "auto"
      ? classification.recommendedTier
      : input.tier;
  const [history, priorClarifyingTurns] = input.threadId
    ? await Promise.all([
        getRecentHistoryTurns(user.id, input.threadId),
        countRecentClarifyingTurns(user.id, input.threadId),
      ])
    : [[], 0];

  const result = await generateGeminiText({
    input: effectiveMessage,
    ...(input.image
      ? { image: { mimeType: input.image.mimeType, dataBase64: input.image.dataBase64 } }
      : {}),
    history,
    tier: selectedTier,
    systemInstruction: buildAgronomySystemInstruction(promptContext),
    maxOutputTokens: 800,
    store: false,
  });

  if (!result.ok) {
    console.error("[FarmPulse AI] Gemini request failed:", result.error);
    const status = result.status ?? 502;
    const error =
      status === 503
        ? "FarmPulse AI is busy right now. Please try again in a moment."
        : status === 429
          ? "FarmPulse AI is handling many requests right now. Please wait a moment and try again."
          : status === 504
            ? "FarmPulse AI took too long to respond. Please try again."
            : "Could not generate agronomy advice right now. Please try again.";
    return NextResponse.json(
      { ok: false, error, routing: buildRoutingPayload(classification, selectedTier) },
      { status },
    );
  }

  const { visibleText, metadata } = extractAiReplyAndMetadata(result.text);
  const pendingLogCard = buildPendingLogCard(metadata, farmContext);
  const escalationCard = resolveEscalationCard({
    userMessage: effectiveMessage,
    replyText: visibleText,
    metadata,
    hasImage: Boolean(input.image),
    priorClarifyingTurns,
    state,
    agroZone,
  });
  const reply = safetyNotice ? `${visibleText}\n\n${safetyNotice}` : visibleText;
  const [saved] = await Promise.all([
    persistChatExchange({
      userId: user.id,
      threadId: input.threadId,
      userMessage: buildStoredUserMessage(input),
      assistantReply: reply,
      uploadedImage: input.image,
      model: result.model,
      classification,
      selectedTier,
      pendingLogCard,
      groundingSources: grounding.sources,
      escalationCard,
    }),
    persistAiProfileMetadata(user, metadata),
  ]);

  return NextResponse.json({
    ok: true,
    threadId: saved.threadId,
    threadTitle: saved.threadTitle,
    assistantMessageId: saved.assistantMessageId,
    reply,
    model: result.model,
    routing: buildRoutingPayload(classification, selectedTier),
    ...(grounding.sources.length > 0 ? { groundingSources: grounding.sources } : {}),
    ...(escalationCard ? { escalationCard } : {}),
    ...(saved.imageUrl ? { imageUrl: saved.imageUrl } : {}),
    ...(result.interactionId ? { interactionId: result.interactionId } : {}),
    ...(metadata ? { metadata } : {}),
    ...(pendingLogCard ? { pendingLogCard } : {}),
    ...(safetyNotice ? { safetyNotice } : {}),
  });
}

export async function POST(request: Request): Promise<NextResponse> {
  const originError = assertSameOrigin(request);
  if (originError) return originError;

  let limit: Awaited<ReturnType<typeof enforceIpRateLimit>>;
  try {
    limit = await enforceIpRateLimit(request, AI_CHAT_RATE_LIMIT);
  } catch {
    return withNoStore(
      NextResponse.json(
        { ok: false, error: "AI service is unavailable right now." },
        { status: 500 },
      ),
    );
  }
  if (!limit.allowed) return limit.response;

  const finalize = (res: NextResponse) => applyRateLimitHeaders(withNoStore(res), limit.meta);

  const auth = await getAuthenticatedContext();
  if (!auth) {
    return finalize(
      NextResponse.json({ ok: false, error: "Please log in first." }, { status: 401 }),
    );
  }

  let body: unknown;
  try {
    body = (await request.json()) as unknown;
  } catch {
    return finalize(NextResponse.json({ ok: false, error: "Invalid JSON body." }, { status: 400 }));
  }

  const parsed = parseAiChatInput(body);
  if (!parsed.ok) {
    return finalize(NextResponse.json({ ok: false, error: parsed.error }, { status: 400 }));
  }

  if (parsed.data.threadId) {
    const owned = await verifyThreadOwnership(auth.user.id, parsed.data.threadId);
    if (!owned) {
      return finalize(
        NextResponse.json({ ok: false, error: "Conversation not found." }, { status: 404 }),
      );
    }
  }

  const safety = evaluateAiSafety(parsed.data.message, parsed.data.ageConfirmed18Plus);
  let response: NextResponse;
  if (safety.action === "block") {
    response = finalize(
      await persistSafetyResponse(auth.user.id, parsed.data, {
        reply: safety.reply,
        blocked: true,
        safetyReason: safety.reason,
      }),
    );
  } else if (safety.action === "require_age_gate") {
    response = finalize(
      await persistSafetyResponse(auth.user.id, parsed.data, {
        reply: safety.reply,
        requiresAgeConfirmation: true,
      }),
    );
  } else {
    response = finalize(await handleClassifiedTurn(parsed.data, auth.user, safety.safetyNotice));
  }

  await refreshOrRotateSession(auth.session, response);
  return response;
}
