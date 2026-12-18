import { NextResponse } from "next/server";
import { requestOtpForPhone } from "@/lib/auth/otp";
import { normalizePhone } from "@/lib/auth/validation";

export async function POST(request: Request): Promise<NextResponse> {
  let body: unknown;
  try {
    body = (await request.json()) as unknown;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body." }, { status: 400 });
  }

  const rawPhone =
    body && typeof body === "object" ? (body as Record<string, unknown>).phone : undefined;
  const phoneResult = normalizePhone(rawPhone);
  if (!phoneResult.ok) {
    return NextResponse.json({ ok: false, error: phoneResult.error }, { status: 400 });
  }

  try {
    const result = await requestOtpForPhone(phoneResult.data);
    if (!result.ok) {
      return NextResponse.json({ ok: false, error: result.error }, { status: result.status });
    }

    return NextResponse.json({
      ok: true,
      phone: phoneResult.data,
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
