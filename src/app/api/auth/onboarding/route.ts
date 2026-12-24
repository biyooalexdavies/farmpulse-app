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
import { parseOnboardingInput } from "@/lib/auth/validation";
import { getPrismaClient } from "@/lib/prisma";

export async function POST(request: Request): Promise<NextResponse> {
  const originError = assertSameOrigin(request);
  if (originError) return originError;

  let limit: Awaited<ReturnType<typeof enforceIpRateLimit>>;
  try {
    limit = await enforceIpRateLimit(request, AUTH_RATE_LIMITS.onboarding);
  } catch {
    return withNoStore(
      NextResponse.json(
        { ok: false, error: "Could not save onboarding details right now." },
        { status: 500 },
      ),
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

  const parsed = parseOnboardingInput(body);
  if (!parsed.ok) {
    return finalize(NextResponse.json({ ok: false, error: parsed.error }, { status: 400 }));
  }

  const { name, state, lga, roleSelection, lowDataMode } = parsed.data;
  const hasFarmerRole = roleSelection === "FARMER" || roleSelection === "BOTH";
  const hasBuyerRole = roleSelection === "BUYER" || roleSelection === "BOTH";
  const activeRole = roleSelection === "BUYER" ? "BUYER" : "FARMER";

  try {
    const prisma = getPrismaClient();
    const updated = await prisma.user.update({
      where: { id: auth.user.id },
      data: {
        name,
        state,
        lga,
        hasFarmerRole,
        hasBuyerRole,
        activeRole,
        lowDataMode,
        onboardingComplete: true,
      },
    });

    const response = finalize(
      NextResponse.json({
        ok: true,
        user: serializeUser(updated),
        nextPath: "/dashboard",
      }),
    );
    await refreshOrRotateSession(auth.session, response);
    return response;
  } catch {
    return finalize(
      NextResponse.json(
        { ok: false, error: "Could not save onboarding details right now." },
        { status: 500 },
      ),
    );
  }
}
