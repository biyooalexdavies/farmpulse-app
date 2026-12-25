import { NextResponse } from "next/server";
import {
  applyRateLimitHeaders,
  assertSameOrigin,
  enforceIpRateLimit,
  withNoStore,
  type RateLimitPolicy,
} from "@/lib/auth/security";
import { getAuthenticatedContext } from "@/lib/auth/session";
import { createCropLogEntry, createCropLogSchema, listUserRecentLogs } from "@/lib/crops";

const CROP_LOGS_LIST_RATE_LIMIT: RateLimitPolicy = {
  scope: "crops-logs-list",
  maxRequests: 60,
  windowMs: 15 * 60 * 1000,
};

const CROP_LOGS_CREATE_RATE_LIMIT: RateLimitPolicy = {
  scope: "crops-logs-create",
  maxRequests: 30,
  windowMs: 15 * 60 * 1000,
};

export async function GET(request: Request): Promise<NextResponse> {
  let limit: Awaited<ReturnType<typeof enforceIpRateLimit>>;
  try {
    limit = await enforceIpRateLimit(request, CROP_LOGS_LIST_RATE_LIMIT);
  } catch {
    return withNoStore(
      NextResponse.json({ ok: false, error: "Could not load crop logs." }, { status: 500 }),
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

  const plotId = new URL(request.url).searchParams.get("plotId")?.trim() || undefined;

  try {
    const logs = await listUserRecentLogs(auth.user.id, { plotId, limit: 20 });
    return finalize(NextResponse.json({ ok: true, logs }));
  } catch {
    return finalize(
      NextResponse.json({ ok: false, error: "Could not load crop logs." }, { status: 500 }),
    );
  }
}

export async function POST(request: Request): Promise<NextResponse> {
  const originError = assertSameOrigin(request);
  if (originError) return originError;

  let limit: Awaited<ReturnType<typeof enforceIpRateLimit>>;
  try {
    limit = await enforceIpRateLimit(request, CROP_LOGS_CREATE_RATE_LIMIT);
  } catch {
    return withNoStore(
      NextResponse.json({ ok: false, error: "Could not save crop log." }, { status: 500 }),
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

  const parsed = createCropLogSchema.safeParse(body);
  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message ?? "Check the crop log details.";
    return finalize(NextResponse.json({ ok: false, error: message }, { status: 400 }));
  }

  try {
    const log = await createCropLogEntry(auth.user.id, parsed.data);
    if (log === "CLIENT_ID_CONFLICT") {
      return finalize(
        NextResponse.json({ ok: false, error: "Client ID conflict." }, { status: 409 }),
      );
    }
    if (!log) {
      return finalize(NextResponse.json({ ok: false, error: "Plot not found." }, { status: 404 }));
    }
    return finalize(NextResponse.json({ ok: true, log }, { status: 201 }));
  } catch {
    return finalize(
      NextResponse.json({ ok: false, error: "Could not save crop log." }, { status: 500 }),
    );
  }
}
