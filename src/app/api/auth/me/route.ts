import { NextResponse } from "next/server";
import { serializeUser } from "@/lib/auth/serialize";
import { getAuthenticatedContext, refreshOrRotateSession } from "@/lib/auth/session";

export async function GET(): Promise<NextResponse> {
  const auth = await getAuthenticatedContext();
  if (!auth) {
    return NextResponse.json({ ok: false, error: "Not signed in." }, { status: 401 });
  }

  const response = NextResponse.json({ ok: true, user: serializeUser(auth.user) });
  await refreshOrRotateSession(auth.session, response);
  return response;
}
