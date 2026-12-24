import { NextResponse } from "next/server";
import {
  applyRateLimitHeaders,
  assertSameOrigin,
  AUTH_RATE_LIMITS,
  enforceIpRateLimit,
  withNoStore,
} from "@/lib/auth/security";
import { clearSessionCookie, revokeCurrentSession } from "@/lib/auth/session";

export async function POST(request: Request): Promise<NextResponse> {
  const originError = assertSameOrigin(request);
  if (originError) return originError;

  let limit: Awaited<ReturnType<typeof enforceIpRateLimit>>;
  try {
    limit = await enforceIpRateLimit(request, AUTH_RATE_LIMITS.logout);
  } catch {
    const fallback = withNoStore(NextResponse.json({ ok: true }));
    clearSessionCookie(fallback);
    return fallback;
  }
  if (!limit.allowed) return limit.response;

  try {
    await revokeCurrentSession();
  } catch {
    // Still clear cookie cleanly even if session was already removed.
  }

  const response = applyRateLimitHeaders(withNoStore(NextResponse.json({ ok: true })), limit.meta);
  clearSessionCookie(response);
  return response;
}
