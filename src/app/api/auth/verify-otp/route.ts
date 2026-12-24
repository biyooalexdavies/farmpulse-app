import { NextResponse } from "next/server";
import { OTP_RATE_WINDOW_MS, verifyOtpForPhone } from "@/lib/auth/otp";
import { assertSameOrigin, checkIpRateLimit, withNoStore } from "@/lib/auth/security";
import { serializeUser } from "@/lib/auth/serialize";
import { createSessionForUser, setSessionCookie } from "@/lib/auth/session";
import { parseVerifyOtpInput } from "@/lib/auth/validation";

const IP_MAX_OTP_VERIFIES = 40;

export async function POST(request: Request): Promise<NextResponse> {
  const originError = assertSameOrigin(request);
  if (originError) return originError;

  if (!checkIpRateLimit(request, "verify-otp", IP_MAX_OTP_VERIFIES, OTP_RATE_WINDOW_MS)) {
    return withNoStore(
      NextResponse.json(
        { ok: false, error: "Too many verification attempts. Please wait 15 minutes." },
        { status: 429 },
      ),
    );
  }

  let body: unknown;
  try {
    body = (await request.json()) as unknown;
  } catch {
    return withNoStore(
      NextResponse.json({ ok: false, error: "Invalid JSON body." }, { status: 400 }),
    );
  }

  const parsed = parseVerifyOtpInput(body);
  if (!parsed.ok) {
    return withNoStore(NextResponse.json({ ok: false, error: parsed.error }, { status: 400 }));
  }

  const { phone, code, email } = parsed.data;

  try {
    const verified = await verifyOtpForPhone(phone, code, email);
    if (!verified.ok) {
      return withNoStore(
        NextResponse.json({ ok: false, error: verified.error }, { status: verified.status }),
      );
    }

    const token = await createSessionForUser(verified.user.id);
    const nextPath = verified.user.onboardingComplete ? "/dashboard" : "/onboarding";
    const response = withNoStore(
      NextResponse.json({
        ok: true,
        user: serializeUser(verified.user),
        nextPath,
      }),
    );
    setSessionCookie(response, token);
    return response;
  } catch {
    return withNoStore(
      NextResponse.json({ ok: false, error: "Could not verify code right now." }, { status: 500 }),
    );
  }
}
