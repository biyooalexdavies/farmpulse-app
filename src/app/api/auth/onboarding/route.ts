import { NextResponse } from "next/server";
import { assertSameOrigin, withNoStore } from "@/lib/auth/security";
import { serializeUser } from "@/lib/auth/serialize";
import { getAuthenticatedContext, refreshOrRotateSession } from "@/lib/auth/session";
import { parseOnboardingInput } from "@/lib/auth/validation";
import { getPrismaClient } from "@/lib/prisma";

export async function POST(request: Request): Promise<NextResponse> {
  const originError = assertSameOrigin(request);
  if (originError) return originError;

  const auth = await getAuthenticatedContext();
  if (!auth) {
    return withNoStore(
      NextResponse.json({ ok: false, error: "Please log in first." }, { status: 401 }),
    );
  }

  let body: unknown;
  try {
    body = (await request.json()) as unknown;
  } catch {
    return withNoStore(
      NextResponse.json({ ok: false, error: "Invalid JSON body." }, { status: 400 }),
    );
  }

  const parsed = parseOnboardingInput(body);
  if (!parsed.ok) {
    return withNoStore(NextResponse.json({ ok: false, error: parsed.error }, { status: 400 }));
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

    const response = withNoStore(
      NextResponse.json({
        ok: true,
        user: serializeUser(updated),
        nextPath: "/dashboard",
      }),
    );
    await refreshOrRotateSession(auth.session, response);
    return response;
  } catch {
    return withNoStore(
      NextResponse.json(
        { ok: false, error: "Could not save onboarding details right now." },
        { status: 500 },
      ),
    );
  }
}
