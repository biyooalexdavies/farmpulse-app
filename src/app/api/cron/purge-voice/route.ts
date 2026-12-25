import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { purgeExpiredVoiceRecordings } from "@/lib/ai";
import {
  applyRateLimitHeaders,
  enforceIpRateLimit,
  withNoStore,
  type RateLimitPolicy,
} from "@/lib/auth/security";

const CRON_PURGE_RATE_LIMIT: RateLimitPolicy = {
  scope: "cron-purge-voice",
  maxRequests: 10,
  windowMs: 15 * 60 * 1000,
};

function matchesBearerSecret(authHeader: string | null, expectedSecret: string): boolean {
  if (!authHeader || !authHeader.startsWith("Bearer ")) return false;
  const provided = authHeader.slice("Bearer ".length).trim();
  const a = Buffer.from(provided, "utf8");
  const b = Buffer.from(expectedSecret, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export async function POST(request: Request): Promise<NextResponse> {
  let limit: Awaited<ReturnType<typeof enforceIpRateLimit>>;
  try {
    limit = await enforceIpRateLimit(request, CRON_PURGE_RATE_LIMIT);
  } catch {
    return withNoStore(
      NextResponse.json({ ok: false, error: "Cleanup service unavailable." }, { status: 500 }),
    );
  }
  if (!limit.allowed) return limit.response;

  const finalize = (res: NextResponse) => applyRateLimitHeaders(withNoStore(res), limit.meta);

  const secret = process.env.CRON_SECRET?.trim();
  if (!secret || secret.length < 16) {
    return finalize(
      NextResponse.json(
        { ok: false, error: "Cron cleanup secret is not configured." },
        { status: 503 },
      ),
    );
  }

  if (!matchesBearerSecret(request.headers.get("authorization"), secret)) {
    return finalize(NextResponse.json({ ok: false, error: "Unauthorized." }, { status: 401 }));
  }

  try {
    const purgedCount = await purgeExpiredVoiceRecordings();
    return finalize(NextResponse.json({ ok: true, purgedCount }));
  } catch {
    return finalize(
      NextResponse.json(
        { ok: false, error: "Could not purge expired recordings." },
        { status: 500 },
      ),
    );
  }
}
