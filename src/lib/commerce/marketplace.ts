import type { Prisma } from "@/generated/prisma/client";
import type { MarketplaceFilterInput, MarketplaceListingCard } from "@/lib/commerce/validation";
import { getPrismaClient } from "@/lib/prisma";

const MAX_MARKETPLACE_RESULTS = 40;

export async function searchActiveMarketplaceListings(
  filters: MarketplaceFilterInput,
): Promise<MarketplaceListingCard[]> {
  const prisma = getPrismaClient();

  const where: Prisma.HarvestListingWhereInput = {
    status: "ACTIVE",
    quantityAvailable: {
      gt: 0,
      ...(filters.minQty !== undefined ? { gte: filters.minQty } : {}),
      ...(filters.maxQty !== undefined ? { lte: filters.maxQty } : {}),
    },
    ...(filters.grade ? { grade: filters.grade } : {}),
    ...(filters.state ? { state: { contains: filters.state, mode: "insensitive" } } : {}),
    ...(filters.minPrice !== undefined || filters.maxPrice !== undefined
      ? {
          pricePerUnitNgn: {
            ...(filters.minPrice !== undefined ? { gte: filters.minPrice } : {}),
            ...(filters.maxPrice !== undefined ? { lte: filters.maxPrice } : {}),
          },
        }
      : {}),
    ...(filters.harvestFrom
      ? { harvestWindowEnd: { gte: new Date(`${filters.harvestFrom}T00:00:00.000Z`) } }
      : {}),
    ...(filters.harvestTo
      ? { harvestWindowStart: { lte: new Date(`${filters.harvestTo}T00:00:00.000Z`) } }
      : {}),
    ...(filters.q
      ? {
          OR: [
            { cropName: { contains: filters.q, mode: "insensitive" } },
            { lga: { contains: filters.q, mode: "insensitive" } },
            { state: { contains: filters.q, mode: "insensitive" } },
            { description: { contains: filters.q, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const orderBy: Prisma.HarvestListingOrderByWithRelationInput =
    filters.sort === "price_asc"
      ? { pricePerUnitNgn: "asc" }
      : filters.sort === "price_desc"
        ? { pricePerUnitNgn: "desc" }
        : { createdAt: "desc" };

  const rows = await prisma.harvestListing.findMany({
    where,
    orderBy,
    take: MAX_MARKETPLACE_RESULTS,
    select: {
      id: true,
      cropName: true,
      grade: true,
      quantityAvailable: true,
      unit: true,
      pricePerUnitNgn: true,
      harvestWindowStart: true,
      harvestWindowEnd: true,
      state: true,
      lga: true,
      description: true,
      createdAt: true,
      user: { select: { name: true } },
      photos: {
        orderBy: { createdAt: "asc" },
        select: { id: true, isLiveCamera: true },
      },
    },
  });

  return rows.map((row) => ({
    id: row.id,
    cropName: row.cropName,
    grade: row.grade,
    quantityAvailable: row.quantityAvailable,
    unit: row.unit,
    pricePerUnitNgn: row.pricePerUnitNgn,
    harvestWindowStart: row.harvestWindowStart.toISOString().slice(0, 10),
    harvestWindowEnd: row.harvestWindowEnd.toISOString().slice(0, 10),
    state: row.state,
    lga: row.lga,
    description: row.description,
    hasLivePhoto: row.photos.some((photo) => photo.isLiveCamera),
    photoUrl: row.photos[0] ? `/api/commerce/photos/${row.photos[0].id}` : null,
    photoCount: row.photos.length,
    sellerDisplayName: row.user.name?.trim() || "FarmPulse Farmer",
    createdAt: row.createdAt.toISOString(),
  }));
}
