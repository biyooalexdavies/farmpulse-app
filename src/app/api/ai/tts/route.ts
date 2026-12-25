import { NextResponse } from "next/server";
import { parseTtsInput, synthesizeReplySpeech } from "@/lib/ai";
import {
  applyRateLimitHeaders,
  assertSameOrigin,
  enforceIpRateLimit,
  withNoStore,
  type RateLimitPolicy,
} from "@/lib/auth/security";
import { getAuthenticatedContext } from "@/lib/auth/session";

const AI_TTS_RATE_LIMIT: RateLimitPolicy = {
  scope: "ai-tts",
  maxRequests: 30,
  windowMs: 15 * 60 * 1000,
};

export async function POST(request: Request): Promise<NextResponse> {
  const originError = assertSameOrigin(request);
  if (originError) return originError;

  let limit: Awaited<ReturnType<typeof enforceIpRateLimit>>;
  try {
    limit = await enforceIpRateLimit(request, AI_TTS_RATE_LIMIT);
  } catch {
    return withNoStore(
      NextResponse.json(
        { ok: false, fallback: "browser_tts", error: "Speech service unavailable." },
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
    body = await request.json();
  } catch {
    return finalize(NextResponse.json({ ok: false, error: "Invalid JSON body." }, { status: 400 }));
  }

  const parsed = parseTtsInput(body);
  if (!parsed.ok) {
    return finalize(NextResponse.json({ ok: false, error: parsed.error }, { status: 400 }));
  }

  const result = await synthesizeReplySpeech(parsed.data.text);
  if (!result.ok) {
    return finalize(
      NextResponse.json(
        { ok: false, fallback: result.fallback, error: result.error },
        { status: 503 },
      ),
    );
  }

  return finalize(
    NextResponse.json({
      ok: true,
      messageId: parsed.data.messageId,
      mimeType: result.mimeType,
      audioBase64: result.audioBase64,
      model: result.model,
    }),
  );
}
