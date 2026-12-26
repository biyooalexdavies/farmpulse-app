import { NextResponse } from "next/server";
import {
  applyRateLimitHeaders,
  assertSameOrigin,
  enforceIpRateLimit,
  withNoStore,
  type RateLimitPolicy,
} from "@/lib/auth/security";
import { getAuthenticatedContext } from "@/lib/auth/session";
import { createOrderSchema, listUserOrders, placeOrderAtomic } from "@/lib/commerce";

const ORDERS_READ_LIMIT: RateLimitPolicy = {
  scope: "commerce-orders-list",
  maxRequests: 60,
  windowMs: 15 * 60 * 1000,
};

const ORDERS_CREATE_LIMIT: RateLimitPolicy = {
  scope: "commerce-orders-create",
  maxRequests: 20,
  windowMs: 15 * 60 * 1000,
};

export async function GET(request: Request): Promise<NextResponse> {
  let limit: Awaited<ReturnType<typeof enforceIpRateLimit>>;
  try {
    limit = await enforceIpRateLimit(request, ORDERS_READ_LIMIT);
  } catch {
    return withNoStore(
      NextResponse.json({ ok: false, error: "Could not load orders." }, { status: 500 }),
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

  const roleParam = new URL(request.url).searchParams.get("role")?.toUpperCase();
  const role: "BUYER" | "FARMER" =
    roleParam === "FARMER" ? "FARMER" : roleParam === "BUYER" ? "BUYER" : auth.user.activeRole;

  try {
    const orders = await listUserOrders(auth.user.id, role);
    return finalize(NextResponse.json({ ok: true, orders }));
  } catch {
    return finalize(
      NextResponse.json({ ok: false, error: "Could not load orders." }, { status: 500 }),
    );
  }
}

export async function POST(request: Request): Promise<NextResponse> {
  const originError = assertSameOrigin(request);
  if (originError) return originError;

  let limit: Awaited<ReturnType<typeof enforceIpRateLimit>>;
  try {
    limit = await enforceIpRateLimit(request, ORDERS_CREATE_LIMIT);
  } catch {
    return withNoStore(
      NextResponse.json({ ok: false, error: "Could not place order." }, { status: 500 }),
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
    return finalize(NextResponse.json({ ok: false, error: "Invalid JSON body." }, { status: 400 }));
  }

  const parsed = createOrderSchema.safeParse(body);
  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message ?? "Check your order details.";
    return finalize(NextResponse.json({ ok: false, error: message }, { status: 400 }));
  }

  try {
    const result = await placeOrderAtomic(auth.user.id, parsed.data);
    if (!result.ok) {
      const status = result.code === "NOT_FOUND" ? 404 : result.code === "SELF_ORDER" ? 400 : 409;
      return finalize(NextResponse.json({ ok: false, error: result.error }, { status }));
    }
    return finalize(
      NextResponse.json(
        { ok: true, order: result.order, deduplicated: result.deduplicated },
        { status: result.deduplicated ? 200 : 201 },
      ),
    );
  } catch {
    return finalize(
      NextResponse.json({ ok: false, error: "Could not place order." }, { status: 500 }),
    );
  }
}
