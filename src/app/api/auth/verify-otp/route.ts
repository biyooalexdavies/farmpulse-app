import { NextResponse } from "next/server";
import { verifyOtpForPhone } from "@/lib/auth/otp";
import { serializeUser } from "@/lib/auth/serialize";
import { createSessionForUser, setSessionCookie } from "@/lib/auth/session";
import { normalizeEmail, normalizePhone, parseOtpCode } from "@/lib/auth/validation";

export async function POST(request: Request): Promise<NextResponse> {
  let body: unknown;
  try {
    body = (await request.json()) as unknown;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body." }, { status: 400 });
  }

  const record = body && typeof body === "object" ? (body as Record<string, unknown>) : {};
  const phoneResult = normalizePhone(record.phone);
  if (!phoneResult.ok) {
    return NextResponse.json({ ok: false, error: phoneResult.error }, { status: 400 });
  }

  const codeResult = parseOtpCode(record.code);
  if (!codeResult.ok) {
    return NextResponse.json({ ok: false, error: codeResult.error }, { status: 400 });
  }

  let validatedEmail: string | undefined;
  if (record.email !== undefined && record.email !== null && record.email !== "") {
    const emailResult = normalizeEmail(record.email);
    if (!emailResult.ok) {
      return NextResponse.json({ ok: false, error: emailResult.error }, { status: 400 });
    }
    validatedEmail = emailResult.data;
  }

  try {
    const verified = await verifyOtpForPhone(phoneResult.data, codeResult.data, validatedEmail);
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
