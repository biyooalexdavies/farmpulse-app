import { NextResponse } from "next/server";
import { verifyOtpForPhone } from "@/lib/auth/otp";
import {
  applyRateLimitHeaders,
  assertSameOrigin,
  AUTH_RATE_LIMITS,
  enforceIpRateLimit,
  withNoStore,
} from "@/lib/auth/security";
import { serializeUser } from "@/lib/auth/serialize";
import { createSessionForUser, setSessionCookie } from "@/lib/auth/session";
import { parseVerifyOtpInput } from "@/lib/auth/validation";

export async function POST(request: Request): Promise<NextResponse> {
  const originError = assertSameOrigin(request);
  if (originError) return originError;

  let limit: Awaited<ReturnType<typeof enforceIpRateLimit>>;
  try {
    limit = await enforceIpRateLimit(request, AUTH_RATE_LIMITS.verifyOtp);
  } catch {
    return withNoStore(
      NextResponse.json({ ok: false, error: "Could not verify code right now." }, { status: 500 }),
    );
  }
  if (!limit.allowed) return limit.response;

  const finalize = (res: NextResponse) => applyRateLimitHeaders(withNoStore(res), limit.meta);

  let body: unknown;
  try {
    body = (await request.json()) as unknown;
  } catch {
    return finalize(NextResponse.json({ ok: false, error: "Invalid JSON body." }, { status: 400 }));
  }

  const parsed = parseVerifyOtpInput(body);
  if (!parsed.ok) {
    return finalize(NextResponse.json({ ok: false, error: parsed.error }, { status: 400 }));
  }

  const { phone, code, email } = parsed.data;

  try {
    const verified = await verifyOtpForPhone(phone, code, email);
    if (!verified.ok) {
      return finalize(
        NextResponse.json({ ok: false, error: verified.error }, { status: verified.status }),
      );
    }

    const token = await createSessionForUser(verified.user.id);
    const nextPath = verified.user.onboardingComplete ? "/dashboard" : "/onboarding";
    const response = finalize(
      NextResponse.json({
        ok: true,
        user: serializeUser(verified.user),
        nextPath,
      }),
    );
    setSessionCookie(response, token);
    return response;
  } catch {
    return finalize(
      NextResponse.json({ ok: false, error: "Could not verify code right now." }, { status: 500 }),
    );
  }
}
