import { NextResponse } from "next/server";
import {
  applyRateLimitHeaders,
  AUTH_RATE_LIMITS,
  enforceIpRateLimit,
  withNoStore,
} from "@/lib/auth/security";
import { serializeUser } from "@/lib/auth/serialize";
import { getAuthenticatedContext, refreshOrRotateSession } from "@/lib/auth/session";

export async function GET(request: Request): Promise<NextResponse> {
  let limit: Awaited<ReturnType<typeof enforceIpRateLimit>>;
  try {
    limit = await enforceIpRateLimit(request, AUTH_RATE_LIMITS.me);
  } catch {
    return withNoStore(
      NextResponse.json(
        { ok: false, error: "Could not verify session right now." },
        { status: 500 },
      ),
    );
  }
  if (!limit.allowed) return limit.response;

  const finalize = (res: NextResponse) => applyRateLimitHeaders(withNoStore(res), limit.meta);

  const auth = await getAuthenticatedContext();
  if (!auth) {
    return finalize(NextResponse.json({ ok: false, error: "Not signed in." }, { status: 401 }));
  }

  const response = finalize(NextResponse.json({ ok: true, user: serializeUser(auth.user) }));
  await refreshOrRotateSession(auth.session, response);
  return response;
}
