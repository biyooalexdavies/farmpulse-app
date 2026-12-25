import crypto from "node:crypto";
import type { HarvestListing, HarvestListingPhoto } from "@/generated/prisma/client";
import {
  DEFAULT_COMMISSION_RATE,
  MAX_LISTING_PHOTO_BYTES,
  computeNetPayout,
  maskPublicContactInfo,
  type CreateHarvestListingInput,
  type ListingPhotoInput,
  type PublicHarvestListing,
  type UpdateHarvestListingInput,
} from "@/lib/commerce/validation";
import { getPrismaClient } from "@/lib/prisma";

const TX_OPTIONS = { maxWait: 10_000, timeout: 20_000 };
const ANOMALY_DEVIATION = 0.5;
const MIN_REGIONAL_LISTINGS_FOR_MEDIAN = 10;

interface DecodedPhoto {
  buffer: Buffer;
  sha256: string;
  mimeType: ListingPhotoInput["mimeType"];
  width: number;
  height: number;
  isLiveCamera: boolean;
}

function matchesImageMagicBytes(buffer: Buffer, mimeType: ListingPhotoInput["mimeType"]): boolean {
  if (mimeType === "image/jpeg") {
    return buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mimeType === "image/png") {
    return (
      buffer.length >= 8 &&
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47 &&
      buffer[4] === 0x0d &&
      buffer[5] === 0x0a &&
      buffer[6] === 0x1a &&
      buffer[7] === 0x0a
    );
  }
  return (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  );
}

export function decodeAndVerifyListingPhotos(
  photos: readonly ListingPhotoInput[],
): { ok: true; data: DecodedPhoto[] } | { ok: false; error: string } {
  const decoded: DecodedPhoto[] = [];
  for (const photo of photos) {
    const buffer = Buffer.from(photo.dataBase64, "base64");
    if (buffer.byteLength === 0 || buffer.byteLength > MAX_LISTING_PHOTO_BYTES) {
      return { ok: false, error: "Each photo must be 2 MB or smaller after shrinking." };
    }
    if (!matchesImageMagicBytes(buffer, photo.mimeType)) {
      return { ok: false, error: "Uploaded photo format does not match PNG, WEBP, or JPG." };
    }
    decoded.push({
      buffer,
      sha256: crypto.createHash("sha256").update(buffer).digest("hex"),
      mimeType: photo.mimeType,
      width: photo.width,
      height: photo.height,
      isLiveCamera: photo.isLiveCamera,
    });
  }
  return { ok: true, data: decoded };
}

function computeMedian(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) return sorted[mid] ?? 0;
  return ((sorted[mid - 1] ?? 0) + (sorted[mid] ?? 0)) / 2;
}

export async function evaluateReferencePrice(params: {
  cropName: string;
  unit: string;
  state: string;
  pricePerUnitNgn: number;
}): Promise<{ status: "ACTIVE" | "PENDING_REVIEW"; reviewReason: string | null }> {
  const prisma = getPrismaClient();
  const normalizedCrop = params.cropName.trim().toLowerCase();
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

  const regionalRows = await prisma.harvestListing.findMany({
    where: {
      status: "ACTIVE",
      state: { equals: params.state, mode: "insensitive" },
      unit: params.unit,
      cropName: { equals: params.cropName, mode: "insensitive" },
      createdAt: { gte: thirtyDaysAgo },
    },
    select: { pricePerUnitNgn: true },
    take: 50,
  });

  let baseline: number | null = null;
  let sourceLabel = "regional median";

  if (regionalRows.length >= MIN_REGIONAL_LISTINGS_FOR_MEDIAN) {
    baseline = computeMedian(regionalRows.map((row) => row.pricePerUnitNgn));
  } else {
    const refs = await prisma.referencePrice.findMany();
    const matchedRef = refs.find(
      (ref) =>
        normalizedCrop.includes(ref.cropKey) ||
        ref.cropKey.includes(normalizedCrop) ||
        ref.cropLabel.toLowerCase() === normalizedCrop,
    );
    if (matchedRef && matchedRef.unit === params.unit) {
      baseline = matchedRef.referencePriceNgn;
      sourceLabel = `weekly ${matchedRef.cropLabel} reference`;
    }
  }

  if (baseline === null || baseline <= 0) {
    return { status: "ACTIVE", reviewReason: null };
  }

  const lowerBound = baseline * (1 - ANOMALY_DEVIATION);
  const upperBound = baseline * (1 + ANOMALY_DEVIATION);
  if (params.pricePerUnitNgn < lowerBound || params.pricePerUnitNgn > upperBound) {
    return {
      status: "PENDING_REVIEW",
      reviewReason: `Price is more than 50% outside the ${sourceLabel} (₦${Math.round(baseline).toLocaleString("en-NG")}/${params.unit}). Queued for quick review.`,
    };
  }

  return { status: "ACTIVE", reviewReason: null };
}

type ListingWithPhotos = HarvestListing & {
  photos: Array<Pick<HarvestListingPhoto, "id" | "isLiveCamera" | "width" | "height">>;
};

export function serializeHarvestListing(row: ListingWithPhotos): PublicHarvestListing {
  return {
    id: row.id,
    plotId: row.plotId,
    cropName: row.cropName,
    grade: row.grade,
    quantityAvailable: row.quantityAvailable,
    unit: row.unit,
    pricePerUnitNgn: row.pricePerUnitNgn,
    commissionRate: row.commissionRate,
    netPayoutPerUnitNgn: row.netPayoutPerUnitNgn,
    harvestWindowStart: row.harvestWindowStart.toISOString().slice(0, 10),
    harvestWindowEnd: row.harvestWindowEnd.toISOString().slice(0, 10),
    state: row.state,
    lga: row.lga,
    description: row.description,
    status: row.status,
    reviewReason: row.reviewReason,
    photos: row.photos.map((photo) => ({
      id: photo.id,
      url: `/api/commerce/photos/${photo.id}`,
      isLiveCamera: photo.isLiveCamera,
      width: photo.width,
      height: photo.height,
    })),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function createHarvestListing(
  userId: string,
  input: CreateHarvestListingInput,
  decodedPhotos: DecodedPhoto[],
): Promise<PublicHarvestListing> {
  const prisma = getPrismaClient();
  const maskedDescription = maskPublicContactInfo(input.description ?? "");
  const netPayoutPerUnitNgn = computeNetPayout(input.pricePerUnitNgn, DEFAULT_COMMISSION_RATE);

  let verifiedPlotId: string | null = null;
  if (input.plotId) {
    const ownedPlot = await prisma.cropPlot.findFirst({
      where: { id: input.plotId, userId },
      select: { id: true },
    });
    if (ownedPlot) verifiedPlotId = ownedPlot.id;
  }

  const priceCheck = await evaluateReferencePrice({
    cropName: input.cropName,
    unit: input.unit,
    state: input.state,
    pricePerUnitNgn: input.pricePerUnitNgn,
  });

  return prisma.$transaction(async (tx) => {
    const created = await tx.harvestListing.create({
      data: {
        userId,
        plotId: verifiedPlotId,
        cropName: input.cropName,
        grade: input.grade,
        quantityAvailable: input.quantityAvailable,
        unit: input.unit,
        pricePerUnitNgn: input.pricePerUnitNgn,
        commissionRate: DEFAULT_COMMISSION_RATE,
        netPayoutPerUnitNgn,
        harvestWindowStart: new Date(`${input.harvestWindowStart}T00:00:00.000Z`),
        harvestWindowEnd: new Date(`${input.harvestWindowEnd}T00:00:00.000Z`),
        state: input.state,
        lga: input.lga,
        description: maskedDescription,
        status: priceCheck.status,
        reviewReason: priceCheck.reviewReason,
      },
    });

    const savedPhotos: Array<
      Pick<HarvestListingPhoto, "id" | "isLiveCamera" | "width" | "height">
    > = [];
    for (const photo of decodedPhotos) {
      const saved = await tx.harvestListingPhoto.create({
        data: {
          listingId: created.id,
          storageProvider: "DATABASE",
          mimeType: photo.mimeType,
          sizeBytes: photo.buffer.byteLength,
          width: photo.width,
          height: photo.height,
          isLiveCamera: photo.isLiveCamera,
          sha256: photo.sha256,
          data: new Uint8Array(photo.buffer),
        },
        select: { id: true, isLiveCamera: true, width: true, height: true },
      });
      savedPhotos.push(saved);
    }

    return serializeHarvestListing({ ...created, photos: savedPhotos });
  }, TX_OPTIONS);
}

export async function listFarmerListings(userId: string): Promise<PublicHarvestListing[]> {
  const prisma = getPrismaClient();
  const rows = await prisma.harvestListing.findMany({
    where: { userId },
    orderBy: [{ createdAt: "desc" }],
    take: 50,
    include: {
      photos: {
        orderBy: { createdAt: "asc" },
        select: { id: true, isLiveCamera: true, width: true, height: true },
      },
    },
  });
  return rows.map((row) => serializeHarvestListing(row));
}

export async function updateFarmerListing(
  userId: string,
  listingId: string,
  input: UpdateHarvestListingInput,
): Promise<PublicHarvestListing | null> {
  const prisma = getPrismaClient();
  const existing = await prisma.harvestListing.findFirst({
    where: { id: listingId, userId },
  });
  if (!existing) return null;

  const nextPrice = input.pricePerUnitNgn ?? existing.pricePerUnitNgn;
  let nextStatus = input.status ?? existing.status;
  let nextReviewReason = existing.reviewReason;

  // Never let a farmer self-activate a PENDING_REVIEW listing by editing price without re-checking.
  if (input.pricePerUnitNgn !== undefined || input.status === "ACTIVE") {
    const check = await evaluateReferencePrice({
      cropName: existing.cropName,
      unit: existing.unit,
      state: existing.state,
      pricePerUnitNgn: nextPrice,
    });
    if (check.status === "PENDING_REVIEW") {
      nextStatus = "PENDING_REVIEW";
      nextReviewReason = check.reviewReason;
    } else if (existing.status === "PENDING_REVIEW" || input.status === "ACTIVE") {
      nextStatus = "ACTIVE";
      nextReviewReason = null;
    }
  }

  const updated = await prisma.harvestListing.update({
    where: { id: existing.id },
    data: {
      ...(input.quantityAvailable !== undefined
        ? { quantityAvailable: input.quantityAvailable }
        : {}),
      pricePerUnitNgn: nextPrice,
      netPayoutPerUnitNgn: computeNetPayout(nextPrice, existing.commissionRate),
      ...(input.description !== undefined
        ? { description: maskPublicContactInfo(input.description) }
        : {}),
      status: nextStatus,
      reviewReason: nextReviewReason,
    },
    include: {
      photos: {
        orderBy: { createdAt: "asc" },
        select: { id: true, isLiveCamera: true, width: true, height: true },
      },
    },
  });

  return serializeHarvestListing(updated);
}
