import { NextResponse } from "next/server";
import {
  applyRateLimitHeaders,
  assertSameOrigin,
  AUTH_RATE_LIMITS,
  enforceIpRateLimit,
  withNoStore,
} from "@/lib/auth/security";
import { serializeUser } from "@/lib/auth/serialize";
import { getAuthenticatedContext, refreshOrRotateSession } from "@/lib/auth/session";
import { parseRoleSwitchInput } from "@/lib/auth/validation";
import { getPrismaClient } from "@/lib/prisma";

export async function POST(request: Request): Promise<NextResponse> {
  const originError = assertSameOrigin(request);
  if (originError) return originError;

  let limit: Awaited<ReturnType<typeof enforceIpRateLimit>>;
  try {
    limit = await enforceIpRateLimit(request, AUTH_RATE_LIMITS.switchRole);
  } catch {
    return withNoStore(
      NextResponse.json({ ok: false, error: "Could not switch role right now." }, { status: 500 }),
    );
  }
  if (!limit.allowed) return limit.response;

  const finalize = (res: NextResponse) => applyRateLimitHeaders(withNoStore(res), limit.meta);

  const auth = await getAuthenticatedContext();
  if (!auth) {
    return finalize(
      NextResponse.json({ ok: false, error: "Please log in first." }, { status: 401 }),
    );
  }

  let body: unknown;
  try {
    body = (await request.json()) as unknown;
  } catch {
    return finalize(NextResponse.json({ ok: false, error: "Invalid JSON body." }, { status: 400 }));
  }

  const parsed = parseRoleSwitchInput(body);
  if (!parsed.ok) {
    return finalize(NextResponse.json({ ok: false, error: parsed.error }, { status: 400 }));
  }

  const targetRole = parsed.data;
  if (targetRole === "FARMER" && !auth.user.hasFarmerRole) {
    return finalize(
      NextResponse.json(
        { ok: false, error: "Farmer profile is not enabled on this account." },
        { status: 403 },
      ),
    );
  }
  if (targetRole === "BUYER" && !auth.user.hasBuyerRole) {
    return finalize(
      NextResponse.json(
        { ok: false, error: "Buyer profile is not enabled on this account." },
        { status: 403 },
      ),
    );
  }

  try {
    const prisma = getPrismaClient();
    const updated = await prisma.user.update({
      where: { id: auth.user.id },
      data: { activeRole: targetRole },
    });

    const response = finalize(NextResponse.json({ ok: true, user: serializeUser(updated) }));
    await refreshOrRotateSession(auth.session, response);
    return response;
  } catch {
    return finalize(
      NextResponse.json({ ok: false, error: "Could not switch role right now." }, { status: 500 }),
    );
  }
}
