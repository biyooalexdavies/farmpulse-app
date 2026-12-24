import { NextResponse } from "next/server";
import { requestOtpForPhone } from "@/lib/auth/otp";
import {
  applyRateLimitHeaders,
  assertSameOrigin,
  AUTH_RATE_LIMITS,
  enforceIpRateLimit,
  withNoStore,
} from "@/lib/auth/security";
import { parseRequestOtpInput } from "@/lib/auth/validation";

export async function POST(request: Request): Promise<NextResponse> {
  const originError = assertSameOrigin(request);
  if (originError) return originError;

  let limit: Awaited<ReturnType<typeof enforceIpRateLimit>>;
  try {
    limit = await enforceIpRateLimit(request, AUTH_RATE_LIMITS.requestOtp);
  } catch {
    return withNoStore(
      NextResponse.json(
        { ok: false, error: "Could not send verification code right now." },
        { status: 500 },
      ),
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

  const parsed = parseRequestOtpInput(body);
  if (!parsed.ok) {
    return finalize(NextResponse.json({ ok: false, error: parsed.error }, { status: 400 }));
  }

  const { phone } = parsed.data;

  try {
    const result = await requestOtpForPhone(phone);
    if (!result.ok) {
      return finalize(
        NextResponse.json({ ok: false, error: result.error }, { status: result.status }),
      );
    }

    return finalize(
      NextResponse.json({
        ok: true,
        phone,
        expiresInSeconds: result.expiresInSeconds,
        ...(result.devOtp ? { devOtp: result.devOtp } : {}),
      }),
    );
  } catch {
    return finalize(
      NextResponse.json(
        { ok: false, error: "Could not send verification code right now." },
        { status: 500 },
      ),
    );
  }
}
