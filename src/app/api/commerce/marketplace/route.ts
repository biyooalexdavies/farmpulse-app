import { NextResponse } from "next/server";
import {
  applyRateLimitHeaders,
  enforceIpRateLimit,
  withNoStore,
  type RateLimitPolicy,
} from "@/lib/auth/security";
import { getAuthenticatedContext } from "@/lib/auth/session";
import { marketplaceFilterSchema, searchActiveMarketplaceListings } from "@/lib/commerce";

const MARKETPLACE_READ_LIMIT: RateLimitPolicy = {
  scope: "commerce-marketplace-list",
  maxRequests: 60,
  windowMs: 15 * 60 * 1000,
};

export async function GET(request: Request): Promise<NextResponse> {
  let limit: Awaited<ReturnType<typeof enforceIpRateLimit>>;
  try {
    limit = await enforceIpRateLimit(request, MARKETPLACE_READ_LIMIT);
  } catch {
    return withNoStore(
      NextResponse.json({ ok: false, error: "Could not load marketplace." }, { status: 500 }),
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

  const sp = new URL(request.url).searchParams;
  const parsed = marketplaceFilterSchema.safeParse({
    q: sp.get("q") ?? undefined,
    grade: sp.get("grade") ?? undefined,
    state: sp.get("state") ?? undefined,
    minQty: sp.get("minQty") ?? undefined,
    maxQty: sp.get("maxQty") ?? undefined,
    minPrice: sp.get("minPrice") ?? undefined,
    maxPrice: sp.get("maxPrice") ?? undefined,
    harvestFrom: sp.get("harvestFrom") ?? undefined,
    harvestTo: sp.get("harvestTo") ?? undefined,
    sort: sp.get("sort") ?? undefined,
  });

  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message ?? "Check your marketplace filters.";
    return finalize(NextResponse.json({ ok: false, error: message }, { status: 400 }));
  }

  try {
    const listings = await searchActiveMarketplaceListings(parsed.data);
    return finalize(NextResponse.json({ ok: true, listings }));
  } catch {
    return finalize(
      NextResponse.json({ ok: false, error: "Could not load marketplace." }, { status: 500 }),
    );
  }
}
