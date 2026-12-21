import { NextResponse } from "next/server";
import { requestOtpForPhone } from "@/lib/auth/otp";
import { parseRequestOtpInput } from "@/lib/auth/validation";

export async function POST(request: Request): Promise<NextResponse> {
  let body: unknown;
  try {
    body = (await request.json()) as unknown;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = parseRequestOtpInput(body);
  if (!parsed.ok) {
    return NextResponse.json({ ok: false, error: parsed.error }, { status: 400 });
  }

  const { phone } = parsed.data;

  try {
    const result = await requestOtpForPhone(phone);
    if (!result.ok) {
      return NextResponse.json({ ok: false, error: result.error }, { status: result.status });
    }

    return NextResponse.json({
      ok: true,
      phone,
      expiresInSeconds: result.expiresInSeconds,
      ...(result.devOtp ? { devOtp: result.devOtp } : {}),
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Could not send verification code right now." },
      { status: 500 },
    );
  }
}
