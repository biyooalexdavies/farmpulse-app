import { NextResponse } from "next/server";
import {
  applyRateLimitHeaders,
  assertSameOrigin,
  enforceIpRateLimit,
  withNoStore,
  type RateLimitPolicy,
} from "@/lib/auth/security";
import { getAuthenticatedContext } from "@/lib/auth/session";
import { createCropPlot, createCropPlotSchema, listUserCropPlots } from "@/lib/crops";

const CROPS_LIST_RATE_LIMIT: RateLimitPolicy = {
  scope: "crops-list",
  maxRequests: 60,
  windowMs: 15 * 60 * 1000,
};

const CROPS_CREATE_RATE_LIMIT: RateLimitPolicy = {
  scope: "crops-create",
  maxRequests: 30,
  windowMs: 15 * 60 * 1000,
};

export async function GET(request: Request): Promise<NextResponse> {
  let limit: Awaited<ReturnType<typeof enforceIpRateLimit>>;
  try {
    limit = await enforceIpRateLimit(request, CROPS_LIST_RATE_LIMIT);
  } catch {
    return withNoStore(
      NextResponse.json({ ok: false, error: "Could not load crop plots." }, { status: 500 }),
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

  const includeArchived = new URL(request.url).searchParams.get("includeArchived") === "true";

  try {
    const plots = await listUserCropPlots(auth.user.id, includeArchived);
    return finalize(NextResponse.json({ ok: true, plots }));
  } catch {
    return finalize(
      NextResponse.json({ ok: false, error: "Could not load crop plots." }, { status: 500 }),
    );
  }
}

export async function POST(request: Request): Promise<NextResponse> {
  const originError = assertSameOrigin(request);
  if (originError) return originError;

  let limit: Awaited<ReturnType<typeof enforceIpRateLimit>>;
  try {
    limit = await enforceIpRateLimit(request, CROPS_CREATE_RATE_LIMIT);
  } catch {
    return withNoStore(
      NextResponse.json({ ok: false, error: "Could not save crop plot." }, { status: 500 }),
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
    body = await request.json();
  } catch {
    return finalize(
      NextResponse.json({ ok: false, error: "Invalid request body." }, { status: 400 }),
    );
  }

  const parsed = createCropPlotSchema.safeParse(body);
  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message ?? "Check the crop plot details.";
    return finalize(NextResponse.json({ ok: false, error: message }, { status: 400 }));
  }

  try {
    const plot = await createCropPlot(auth.user.id, parsed.data);
    if (plot === "CLIENT_ID_CONFLICT") {
      return finalize(
        NextResponse.json({ ok: false, error: "Client ID conflict." }, { status: 409 }),
      );
    }
    return finalize(NextResponse.json({ ok: true, plot }, { status: 201 }));
  } catch {
    return finalize(
      NextResponse.json({ ok: false, error: "Could not save crop plot." }, { status: 500 }),
    );
  }
}
