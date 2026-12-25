import { NextResponse } from "next/server";
import {
  applyRateLimitHeaders,
  assertSameOrigin,
  enforceIpRateLimit,
  withNoStore,
  type RateLimitPolicy,
} from "@/lib/auth/security";
import { getAuthenticatedContext } from "@/lib/auth/session";
import { getUserCropPlot, updateCropPlot, updateCropPlotSchema } from "@/lib/crops";

const CROPS_READ_RATE_LIMIT: RateLimitPolicy = {
  scope: "crops-read",
  maxRequests: 60,
  windowMs: 15 * 60 * 1000,
};

const CROPS_UPDATE_RATE_LIMIT: RateLimitPolicy = {
  scope: "crops-update",
  maxRequests: 30,
  windowMs: 15 * 60 * 1000,
};

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  let limit: Awaited<ReturnType<typeof enforceIpRateLimit>>;
  try {
    limit = await enforceIpRateLimit(request, CROPS_READ_RATE_LIMIT);
  } catch {
    return withNoStore(
      NextResponse.json({ ok: false, error: "Could not load crop plot." }, { status: 500 }),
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

  const { id } = await context.params;
  const plotId = id.trim();
  if (!plotId) {
    return finalize(NextResponse.json({ ok: false, error: "Plot not found." }, { status: 404 }));
  }

  try {
    const plot = await getUserCropPlot(auth.user.id, plotId);
    if (!plot) {
      return finalize(NextResponse.json({ ok: false, error: "Plot not found." }, { status: 404 }));
    }
    return finalize(NextResponse.json({ ok: true, plot }));
  } catch {
    return finalize(
      NextResponse.json({ ok: false, error: "Could not load crop plot." }, { status: 500 }),
    );
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  const originError = assertSameOrigin(request);
  if (originError) return originError;

  let limit: Awaited<ReturnType<typeof enforceIpRateLimit>>;
  try {
    limit = await enforceIpRateLimit(request, CROPS_UPDATE_RATE_LIMIT);
  } catch {
    return withNoStore(
      NextResponse.json({ ok: false, error: "Could not update crop plot." }, { status: 500 }),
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

  const { id } = await context.params;
  const plotId = id.trim();
  if (!plotId) {
    return finalize(NextResponse.json({ ok: false, error: "Plot not found." }, { status: 404 }));
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return finalize(
      NextResponse.json({ ok: false, error: "Invalid request body." }, { status: 400 }),
    );
  }

  const parsed = updateCropPlotSchema.safeParse(body);
  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message ?? "Check the crop plot details.";
    return finalize(NextResponse.json({ ok: false, error: message }, { status: 400 }));
  }

  try {
    const plot = await updateCropPlot(auth.user.id, plotId, parsed.data);
    if (!plot) {
      return finalize(NextResponse.json({ ok: false, error: "Plot not found." }, { status: 404 }));
    }
    return finalize(NextResponse.json({ ok: true, plot }));
  } catch {
    return finalize(
      NextResponse.json({ ok: false, error: "Could not update crop plot." }, { status: 500 }),
    );
  }
}
