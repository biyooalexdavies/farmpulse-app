import { NextResponse } from "next/server";
import { OTP_RATE_WINDOW_MS, requestOtpForPhone } from "@/lib/auth/otp";
import { assertSameOrigin, checkIpRateLimit, withNoStore } from "@/lib/auth/security";
import { parseRequestOtpInput } from "@/lib/auth/validation";

const IP_MAX_OTP_SENDS = 30;

export async function POST(request: Request): Promise<NextResponse> {
  const originError = assertSameOrigin(request);
  if (originError) return originError;

  if (!checkIpRateLimit(request, "request-otp", IP_MAX_OTP_SENDS, OTP_RATE_WINDOW_MS)) {
    return withNoStore(
      NextResponse.json(
        { ok: false, error: "Too many requests. Please wait 15 minutes and try again." },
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

  const parsed = parseRequestOtpInput(body);
  if (!parsed.ok) {
    return withNoStore(NextResponse.json({ ok: false, error: parsed.error }, { status: 400 }));
  }

  const { phone } = parsed.data;

  try {
    const result = await requestOtpForPhone(phone);
    if (!result.ok) {
      return withNoStore(
        NextResponse.json({ ok: false, error: result.error }, { status: result.status }),
      );
    }

    return withNoStore(
      NextResponse.json({
        ok: true,
        phone,
        expiresInSeconds: result.expiresInSeconds,
        ...(result.devOtp ? { devOtp: result.devOtp } : {}),
      }),
    );
  } catch {
    return withNoStore(
      NextResponse.json(
        { ok: false, error: "Could not send verification code right now." },
        { status: 500 },
      ),
    );
  }
}
