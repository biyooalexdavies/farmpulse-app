import { NextResponse } from "next/server";
import {
  applyRateLimitHeaders,
  assertSameOrigin,
  enforceIpRateLimit,
  withNoStore,
  type RateLimitPolicy,
} from "@/lib/auth/security";
import { getAuthenticatedContext } from "@/lib/auth/session";
import {
  createHarvestListing,
  createHarvestListingSchema,
  decodeAndVerifyListingPhotos,
  listFarmerListings,
} from "@/lib/commerce";

const LISTINGS_READ_LIMIT: RateLimitPolicy = {
  scope: "commerce-listings-list",
  maxRequests: 60,
  windowMs: 15 * 60 * 1000,
};

const LISTINGS_CREATE_LIMIT: RateLimitPolicy = {
  scope: "commerce-listings-create",
  maxRequests: 20,
  windowMs: 15 * 60 * 1000,
};

export async function GET(request: Request): Promise<NextResponse> {
  let limit: Awaited<ReturnType<typeof enforceIpRateLimit>>;
  try {
    limit = await enforceIpRateLimit(request, LISTINGS_READ_LIMIT);
  } catch {
    return withNoStore(
      NextResponse.json({ ok: false, error: "Could not load listings." }, { status: 500 }),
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

  try {
    const listings = await listFarmerListings(auth.user.id);
    return finalize(NextResponse.json({ ok: true, listings }));
  } catch {
    return finalize(
      NextResponse.json({ ok: false, error: "Could not load listings." }, { status: 500 }),
    );
  }
}

export async function POST(request: Request): Promise<NextResponse> {
  const originError = assertSameOrigin(request);
  if (originError) return originError;

  let limit: Awaited<ReturnType<typeof enforceIpRateLimit>>;
  try {
    limit = await enforceIpRateLimit(request, LISTINGS_CREATE_LIMIT);
  } catch {
    return withNoStore(
      NextResponse.json({ ok: false, error: "Could not publish listing." }, { status: 500 }),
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

  const parsed = createHarvestListingSchema.safeParse(body);
  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message ?? "Check the harvest listing details.";
    return finalize(NextResponse.json({ ok: false, error: message }, { status: 400 }));
  }

  const verifiedPhotos = decodeAndVerifyListingPhotos(parsed.data.photos);
  if (!verifiedPhotos.ok) {
    return finalize(NextResponse.json({ ok: false, error: verifiedPhotos.error }, { status: 400 }));
  }

  try {
    const listing = await createHarvestListing(auth.user.id, parsed.data, verifiedPhotos.data);
    return finalize(NextResponse.json({ ok: true, listing }, { status: 201 }));
  } catch {
    return finalize(
      NextResponse.json({ ok: false, error: "Could not publish listing." }, { status: 500 }),
    );
  }
}
