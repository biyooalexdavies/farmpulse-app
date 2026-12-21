import { NextResponse } from "next/server";
import { verifyOtpForPhone } from "@/lib/auth/otp";
import { serializeUser } from "@/lib/auth/serialize";
import { createSessionForUser, setSessionCookie } from "@/lib/auth/session";
import { parseVerifyOtpInput } from "@/lib/auth/validation";

export async function POST(request: Request): Promise<NextResponse> {
  let body: unknown;
  try {
    body = (await request.json()) as unknown;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = parseVerifyOtpInput(body);
  if (!parsed.ok) {
    return NextResponse.json({ ok: false, error: parsed.error }, { status: 400 });
  }

  const { phone, code, email } = parsed.data;

  try {
    const verified = await verifyOtpForPhone(phone, code, email);
    if (!verified.ok) {
      return NextResponse.json({ ok: false, error: verified.error }, { status: verified.status });
    }

    const token = await createSessionForUser(verified.user.id);
    const nextPath = verified.user.onboardingComplete ? "/dashboard" : "/onboarding";
    const response = NextResponse.json({
      ok: true,
      user: serializeUser(verified.user),
      nextPath,
    });
    setSessionCookie(response, token);
    return response;
  } catch {
    return NextResponse.json(
      { ok: false, error: "Could not verify code right now." },
      { status: 500 },
    );
  }
}
