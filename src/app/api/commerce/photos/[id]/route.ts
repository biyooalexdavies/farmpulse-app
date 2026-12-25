import { NextResponse } from "next/server";
import {
  applyRateLimitHeaders,
  enforceIpRateLimit,
  withNoStore,
  type RateLimitPolicy,
} from "@/lib/auth/security";
import { getAuthenticatedContext } from "@/lib/auth/session";
import { getPrismaClient } from "@/lib/prisma";

const LISTING_PHOTOS_RATE_LIMIT: RateLimitPolicy = {
  scope: "commerce-listing-photos",
  maxRequests: 120,
  windowMs: 15 * 60 * 1000,
};

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  let limit: Awaited<ReturnType<typeof enforceIpRateLimit>>;
  try {
    limit = await enforceIpRateLimit(request, LISTING_PHOTOS_RATE_LIMIT);
  } catch {
    return withNoStore(
      NextResponse.json({ ok: false, error: "Could not load photo." }, { status: 500 }),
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
  const photoId = id.trim();
  if (!photoId) {
    return finalize(NextResponse.json({ ok: false, error: "Photo not found." }, { status: 404 }));
  }

  try {
    const prisma = getPrismaClient();
    const record = await prisma.harvestListingPhoto.findFirst({
      where: {
        id: photoId,
        OR: [{ listing: { status: "ACTIVE" } }, { listing: { userId: auth.user.id } }],
      },
      select: { mimeType: true, data: true, storageProvider: true },
    });

    if (!record || record.storageProvider === "R2" || !record.data) {
      return finalize(NextResponse.json({ ok: false, error: "Photo not found." }, { status: 404 }));
    }

    const bytes = new Uint8Array(record.data);
    return applyRateLimitHeaders(
      new NextResponse(bytes, {
        status: 200,
        headers: {
          "Content-Type": record.mimeType,
          "Content-Length": String(bytes.byteLength),
          "X-Content-Type-Options": "nosniff",
          "Cache-Control": "private, max-age=3600",
        },
      }),
      limit.meta,
    );
  } catch {
    return finalize(
      NextResponse.json({ ok: false, error: "Could not load photo." }, { status: 500 }),
    );
  }
}
