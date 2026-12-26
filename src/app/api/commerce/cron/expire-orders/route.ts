import { NextResponse } from "next/server";
import {
  applyRateLimitHeaders,
  enforceIpRateLimit,
  withNoStore,
  type RateLimitPolicy,
} from "@/lib/auth/security";
import { expireUnconfirmedOrders, verifyBearerSecret } from "@/lib/commerce";

const EXPIRE_ORDERS_LIMIT: RateLimitPolicy = {
  scope: "commerce-cron-expire-orders",
  maxRequests: 10,
  windowMs: 15 * 60 * 1000,
};

export async function POST(request: Request): Promise<NextResponse> {
  let limit: Awaited<ReturnType<typeof enforceIpRateLimit>>;
  try {
    limit = await enforceIpRateLimit(request, EXPIRE_ORDERS_LIMIT);
  } catch {
    return withNoStore(
      NextResponse.json({ ok: false, error: "Expiry service unavailable." }, { status: 500 }),
    );
  }
  if (!limit.allowed) return limit.response;

  const finalize = (res: NextResponse) => applyRateLimitHeaders(withNoStore(res), limit.meta);

  const secret = process.env.CRON_SECRET?.trim();
  if (!secret || secret.length < 16) {
    return finalize(
      NextResponse.json({ ok: false, error: "Cron secret is not configured." }, { status: 503 }),
    );
  }

  if (!verifyBearerSecret(request.headers.get("authorization"), secret)) {
    return finalize(NextResponse.json({ ok: false, error: "Unauthorized." }, { status: 401 }));
  }

  try {
    const refundedCount = await expireUnconfirmedOrders();
    return finalize(NextResponse.json({ ok: true, refundedCount }));
  } catch {
    return finalize(
      NextResponse.json({ ok: false, error: "Could not expire overdue orders." }, { status: 500 }),
    );
  }
}
