import { NextResponse } from "next/server";
import { clearSessionCookie, revokeCurrentSession } from "@/lib/auth/session";

export async function POST(): Promise<NextResponse> {
  try {
    await revokeCurrentSession();
  } catch {
    // Still clear cookie cleanly even if session was already removed.
  }

  const response = NextResponse.json({ ok: true });
  clearSessionCookie(response);
  return response;
}
