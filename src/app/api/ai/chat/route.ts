import { NextResponse } from "next/server";
import {
  AGE_GATE_PROMPT,
  AGROCHEMICAL_SAFETY_NOTICE,
  BANNED_CHEMICAL_REPLY,
  MEDICAL_EMERGENCY_REPLY,
  buildAgronomySystemInstruction,
  classifyAiRequest,
  evaluateAiSafety,
  extractAiReplyAndMetadata,
  generateGeminiText,
  inferNigeriaAgroZone,
  isGeminiConfigured,
  normalizeFarmerExpertise,
  parseAiChatInput,
  persistAiProfileMetadata,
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

const AI_CHAT_RATE_LIMIT: RateLimitPolicy = {
  scope: "ai-chat",
  maxRequests: 30,
  windowMs: 15 * 60 * 1000,
};

function buildPromptContext(input: AiChatInput, user: UserAiMemorySnapshot) {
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

function checkClassifiedSafety(
  classification: AiClassification,
  ageConfirmed18Plus: boolean,
): NextResponse | null {
  if (classification.safetyFlag === "medical_emergency") {
    return NextResponse.json({
      ok: true,
      blocked: true,
      reason: "medical_emergency",
      reply: MEDICAL_EMERGENCY_REPLY,
      routing: buildRoutingPayload(classification, "flash"),
    });
  }
  if (classification.safetyFlag === "banned_chemical") {
    return NextResponse.json({
      ok: true,
      blocked: true,
      reason: "banned_chemical",
      reply: BANNED_CHEMICAL_REPLY,
      routing: buildRoutingPayload(classification, "flash"),
    });
  }
  if (classification.safetyFlag === "agrochemical_18plus" && !ageConfirmed18Plus) {
    return NextResponse.json({
      ok: true,
      requiresAgeConfirmation: true,
      reply: AGE_GATE_PROMPT,
      routing: buildRoutingPayload(classification, "flash"),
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

  const promptContext = buildPromptContext(input, user);
  const classification = await classifyAiRequest(input.message, {
    state: promptContext.state,
    lga: promptContext.lga,
    cropName: promptContext.cropName,
  });

  const classifiedBlock = checkClassifiedSafety(classification, input.ageConfirmed18Plus);
  if (classifiedBlock) return classifiedBlock;

  const safetyNotice =
    initialSafetyNotice ??
    (classification.safetyFlag === "agrochemical_18plus" ? AGROCHEMICAL_SAFETY_NOTICE : undefined);
  const selectedTier = input.tier === "auto" ? classification.recommendedTier : input.tier;
  const systemInstruction = buildAgronomySystemInstruction(promptContext);

  const result = await generateGeminiText({
    input: input.message,
    tier: selectedTier,
    systemInstruction,
    maxOutputTokens: 640,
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
  await persistAiProfileMetadata(user, metadata);
  const reply = safetyNotice ? `${visibleText}\n\n${safetyNotice}` : visibleText;
  return NextResponse.json({
    ok: true,
    reply,
    model: result.model,
    routing: buildRoutingPayload(classification, selectedTier),
    ...(result.interactionId ? { interactionId: result.interactionId } : {}),
    ...(metadata ? { metadata } : {}),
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

  const safety = evaluateAiSafety(parsed.data.message, parsed.data.ageConfirmed18Plus);
  let response: NextResponse;
  if (safety.action === "block") {
    response = finalize(
      NextResponse.json({ ok: true, blocked: true, reason: safety.reason, reply: safety.reply }),
    );
  } else if (safety.action === "require_age_gate") {
    response = finalize(
      NextResponse.json({ ok: true, requiresAgeConfirmation: true, reply: safety.reply }),
    );
  } else {
    response = finalize(await handleClassifiedTurn(parsed.data, auth.user, safety.safetyNotice));
  }

  await refreshOrRotateSession(auth.session, response);
  return response;
}
