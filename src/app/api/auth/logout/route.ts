import { NextResponse } from "next/server";
import { assertSameOrigin, withNoStore } from "@/lib/auth/security";
import { clearSessionCookie, revokeCurrentSession } from "@/lib/auth/session";

export async function POST(request: Request): Promise<NextResponse> {
  const originError = assertSameOrigin(request);
  if (originError) return originError;

  try {
    await revokeCurrentSession();
  } catch {
    // Still clear cookie cleanly even if session was already removed.
  }

  const response = withNoStore(NextResponse.json({ ok: true }));
  clearSessionCookie(response);
  return response;
}
