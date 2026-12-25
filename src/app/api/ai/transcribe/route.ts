import { NextResponse } from "next/server";
import { parseTranscribeInput, persistVoiceRecording, transcribeAudioWithGemini } from "@/lib/ai";
import {
  applyRateLimitHeaders,
  assertSameOrigin,
  enforceIpRateLimit,
  withNoStore,
  type RateLimitPolicy,
} from "@/lib/auth/security";
import { getAuthenticatedContext, refreshOrRotateSession } from "@/lib/auth/session";

const AI_TRANSCRIBE_RATE_LIMIT: RateLimitPolicy = {
  scope: "ai-transcribe",
  maxRequests: 30,
  windowMs: 15 * 60 * 1000,
};

export async function POST(request: Request): Promise<NextResponse> {
  const originError = assertSameOrigin(request);
  if (originError) return originError;

  let limit: Awaited<ReturnType<typeof enforceIpRateLimit>>;
  try {
    limit = await enforceIpRateLimit(request, AI_TRANSCRIBE_RATE_LIMIT);
  } catch {
    return withNoStore(
      NextResponse.json(
        { ok: false, error: "Voice transcription is unavailable right now." },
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

  const parsed = parseTranscribeInput(body);
  if (!parsed.ok) {
    return finalize(NextResponse.json({ ok: false, error: parsed.error }, { status: 400 }));
  }

  const result = await transcribeAudioWithGemini({
    mimeType: parsed.data.mimeType,
    dataBase64: parsed.data.dataBase64,
  });

  let savedVoice: { id: string; deleteAt: string } | undefined;
  if (result.ok) {
    try {
      savedVoice = await persistVoiceRecording({
        userId: auth.user.id,
        audio: parsed.data,
        transcript: result.transcript,
        model: result.model,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "unknown error";
      console.error("[FarmPulse Voice] Could not persist recording:", msg);
    }
  }

  const response = result.ok
    ? finalize(
        NextResponse.json({
          ok: true,
          transcript: result.transcript,
          model: result.model,
          ...(savedVoice
            ? {
                voiceRecordingId: savedVoice.id,
                voiceUrl: `/api/ai/voice/${savedVoice.id}`,
                deleteAt: savedVoice.deleteAt,
              }
            : {}),
        }),
      )
    : finalize(NextResponse.json({ ok: false, error: result.error }, { status: result.status }));

  await refreshOrRotateSession(auth.session, response);
  return response;
}
