import { NextResponse } from "next/server";
import {
  applyRateLimitHeaders,
  assertSameOrigin,
  enforceIpRateLimit,
  withNoStore,
  type RateLimitPolicy,
} from "@/lib/auth/security";
import { getAuthenticatedContext } from "@/lib/auth/session";
import { updateFarmerListing, updateHarvestListingSchema } from "@/lib/commerce";

const LISTINGS_UPDATE_LIMIT: RateLimitPolicy = {
  scope: "commerce-listings-update",
  maxRequests: 30,
  windowMs: 15 * 60 * 1000,
};

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  const originError = assertSameOrigin(request);
  if (originError) return originError;

  let limit: Awaited<ReturnType<typeof enforceIpRateLimit>>;
  try {
    limit = await enforceIpRateLimit(request, LISTINGS_UPDATE_LIMIT);
  } catch {
    return withNoStore(
      NextResponse.json({ ok: false, error: "Could not update listing." }, { status: 500 }),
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
  const listingId = id.trim();
  if (!listingId) {
    return finalize(NextResponse.json({ ok: false, error: "Listing not found." }, { status: 404 }));
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return finalize(NextResponse.json({ ok: false, error: "Invalid JSON body." }, { status: 400 }));
  }

  const parsed = updateHarvestListingSchema.safeParse(body);
  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message ?? "Check the listing update.";
    return finalize(NextResponse.json({ ok: false, error: message }, { status: 400 }));
  }

  try {
    const listing = await updateFarmerListing(auth.user.id, listingId, parsed.data);
    if (!listing) {
      return finalize(
        NextResponse.json({ ok: false, error: "Listing not found." }, { status: 404 }),
      );
    }
    return finalize(NextResponse.json({ ok: true, listing }));
  } catch {
    return finalize(
      NextResponse.json({ ok: false, error: "Could not update listing." }, { status: 500 }),
    );
  }
}
