import { NextResponse } from "next/server";
import {
  applyRateLimitHeaders,
  enforceIpRateLimit,
  withNoStore,
  type RateLimitPolicy,
} from "@/lib/auth/security";
import { getAuthenticatedContext } from "@/lib/auth/session";
import { getPrismaClient } from "@/lib/prisma";

const AI_VOICE_RATE_LIMIT: RateLimitPolicy = {
  scope: "ai-voice",
  maxRequests: 60,
  windowMs: 15 * 60 * 1000,
};

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  let limit: Awaited<ReturnType<typeof enforceIpRateLimit>>;
  try {
    limit = await enforceIpRateLimit(request, AI_VOICE_RATE_LIMIT);
  } catch {
    return withNoStore(
      NextResponse.json(
        { ok: false, error: "Could not load voice recording right now." },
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

  const { id } = await context.params;
  const trimmedId = id.trim();
  if (!trimmedId) {
    return finalize(
      NextResponse.json({ ok: false, error: "Voice recording not found." }, { status: 404 }),
    );
  }

  try {
    const prisma = getPrismaClient();
    const record = await prisma.voiceRecording.findFirst({
      where: { id: trimmedId, userId: auth.user.id },
      select: {
        storageProvider: true,
        mimeType: true,
        data: true,
        deleteAt: true,
        purgedAt: true,
      },
    });

    if (!record) {
      return finalize(
        NextResponse.json({ ok: false, error: "Voice recording not found." }, { status: 404 }),
      );
    }

    if (record.purgedAt || record.deleteAt.getTime() <= Date.now()) {
      return finalize(
        NextResponse.json(
          { ok: false, error: "This voice recording has expired after 24 hours." },
          { status: 410 },
        ),
      );
    }

    if (record.storageProvider === "R2") {
      return finalize(
        NextResponse.json(
          { ok: false, error: "Object storage delivery is not configured yet." },
          { status: 501 },
        ),
      );
    }

    if (!record.data) {
      return finalize(
        NextResponse.json({ ok: false, error: "Voice recording not found." }, { status: 404 }),
      );
    }

    const bytes = new Uint8Array(record.data);
    const response = new NextResponse(bytes, {
      status: 200,
      headers: {
        "Content-Type": record.mimeType,
        "Content-Length": String(bytes.byteLength),
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, max-age=300",
      },
    });
    return applyRateLimitHeaders(response, limit.meta);
  } catch {
    return finalize(
      NextResponse.json(
        { ok: false, error: "Could not load voice recording right now." },
        { status: 500 },
      ),
    );
  }
}
