import { NextResponse } from "next/server";
import {
  applyRateLimitHeaders,
  assertSameOrigin,
  enforceIpRateLimit,
  withNoStore,
  type RateLimitPolicy,
} from "@/lib/auth/security";
import { getAuthenticatedContext } from "@/lib/auth/session";
import { confirmFarmerStock } from "@/lib/commerce";

const ORDERS_CONFIRM_LIMIT: RateLimitPolicy = {
  scope: "commerce-orders-confirm",
  maxRequests: 30,
  windowMs: 15 * 60 * 1000,
};

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  const originError = assertSameOrigin(request);
  if (originError) return originError;

  let limit: Awaited<ReturnType<typeof enforceIpRateLimit>>;
  try {
    limit = await enforceIpRateLimit(request, ORDERS_CONFIRM_LIMIT);
  } catch {
    return withNoStore(
      NextResponse.json({ ok: false, error: "Could not confirm order." }, { status: 500 }),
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
  const orderId = id.trim();
  if (!orderId) {
    return finalize(NextResponse.json({ ok: false, error: "Order not found." }, { status: 404 }));
  }

  try {
    const result = await confirmFarmerStock(auth.user.id, orderId);
    if (!result.ok) {
      const status = result.code === "NOT_FOUND" ? 404 : 409;
      return finalize(NextResponse.json({ ok: false, error: result.error }, { status }));
    }
    return finalize(NextResponse.json({ ok: true, order: result.order }));
  } catch {
    return finalize(
      NextResponse.json({ ok: false, error: "Could not confirm order." }, { status: 500 }),
    );
  }
}
