import { z } from "zod";

export const DEFAULT_COMMISSION_RATE = 0.04;
export const HARVEST_GRADES = ["GRADE_A", "GRADE_B"] as const;
export type HarvestGradeValue = (typeof HARVEST_GRADES)[number];

export const HARVEST_GRADE_LABELS: Readonly<Record<HarvestGradeValue, string>> = {
  GRADE_A: "Grade A",
  GRADE_B: "Grade B",
};

export const HARVEST_UNITS = [
  "crates",
  "bags",
  "kg",
  "baskets",
  "bunches",
  "tubers",
  "liters",
  "tons",
] as const;
export type HarvestUnit = (typeof HARVEST_UNITS)[number];

export const HARVEST_LISTING_STATUSES = ["ACTIVE", "PENDING_REVIEW", "PAUSED", "SOLD_OUT"] as const;
export type HarvestListingStatusValue = (typeof HARVEST_LISTING_STATUSES)[number];

export const LISTING_IMAGE_MIMES = ["image/png", "image/webp", "image/jpeg"] as const;
export const MAX_LISTING_PHOTOS = 4;
export const MAX_LISTING_PHOTO_BYTES = 2 * 1024 * 1024;
export const MAX_LISTING_PHOTO_WIDTH = 2000;
const MAX_PHOTO_BASE64_LENGTH = Math.ceil((MAX_LISTING_PHOTO_BYTES * 4) / 3) + 16;

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function isValidIsoDate(value: string): boolean {
  if (!ISO_DATE_RE.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

export const listingPhotoInputSchema = z.object({
  mimeType: z.enum(LISTING_IMAGE_MIMES, "Only PNG, WEBP, and JPG images are allowed."),
  dataBase64: z
    .string()
    .trim()
    .min(16, "Photo data is invalid.")
    .max(MAX_PHOTO_BASE64_LENGTH, "Photo must be 2 MB or smaller after shrinking."),
  width: z.number().int().min(1).max(MAX_LISTING_PHOTO_WIDTH),
  height: z.number().int().min(1).max(8000),
  isLiveCamera: z.boolean(),
});

export type ListingPhotoInput = z.infer<typeof listingPhotoInputSchema>;

export const createHarvestListingSchema = z
  .object({
    plotId: z.string().trim().min(1).max(80).nullable().optional(),
    cropName: z.string().trim().min(1, "Enter a crop name.").max(80),
    grade: z.enum(HARVEST_GRADES, "Choose Grade A or Grade B."),
    quantityAvailable: z
      .number()
      .finite("Enter a valid quantity.")
      .positive("Quantity must be greater than 0.")
      .max(100_000),
    unit: z.enum(HARVEST_UNITS, "Choose a valid unit."),
    pricePerUnitNgn: z
      .number()
      .finite("Enter a valid price.")
      .positive("Price must be greater than 0.")
      .max(10_000_000),
    harvestWindowStart: z
      .string()
      .trim()
      .refine(isValidIsoDate, "Enter a valid harvest start date."),
    harvestWindowEnd: z.string().trim().refine(isValidIsoDate, "Enter a valid harvest end date."),
    state: z.string().trim().min(2, "Enter the pickup state.").max(80),
    lga: z.string().trim().min(2, "Enter the pickup LGA.").max(80),
    description: z.string().trim().max(500).optional().default(""),
    photos: z
      .array(listingPhotoInputSchema)
      .min(1, "Upload at least 1 crop photo.")
      .max(MAX_LISTING_PHOTOS, `Upload at most ${MAX_LISTING_PHOTOS} photos.`),
  })
  .refine((data) => data.harvestWindowEnd >= data.harvestWindowStart, {
    message: "Harvest end date must be on or after start date.",
    path: ["harvestWindowEnd"],
  })
  .refine((data) => data.photos.some((photo) => photo.isLiveCamera), {
    message: "Include at least 1 live in-app camera photo of your harvest.",
    path: ["photos"],
  });

export type CreateHarvestListingInput = z.infer<typeof createHarvestListingSchema>;

export const updateHarvestListingSchema = z
  .object({
    quantityAvailable: z.number().finite().positive().max(100_000).optional(),
    pricePerUnitNgn: z.number().finite().positive().max(10_000_000).optional(),
    status: z.enum(["ACTIVE", "PAUSED"]).optional(),
    description: z.string().trim().max(500).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "Provide at least one field to update.",
  });

export type UpdateHarvestListingInput = z.infer<typeof updateHarvestListingSchema>;

export interface PublicHarvestListing {
  id: string;
  plotId: string | null;
  cropName: string;
  grade: HarvestGradeValue;
  quantityAvailable: number;
  unit: string;
  pricePerUnitNgn: number;
  commissionRate: number;
  netPayoutPerUnitNgn: number;
  harvestWindowStart: string;
  harvestWindowEnd: string;
  state: string;
  lga: string;
  description: string;
  status: HarvestListingStatusValue;
  reviewReason: string | null;
  photos: Array<{
    id: string;
    url: string;
    isLiveCamera: boolean;
    width: number;
    height: number;
  }>;
  createdAt: string;
  updatedAt: string;
}

export function computeNetPayout(
  pricePerUnitNgn: number,
  commissionRate: number = DEFAULT_COMMISSION_RATE,
): number {
  return Math.round(pricePerUnitNgn * (1 - commissionRate) * 100) / 100;
}

const PHONE_RE = /(?:\+?234|0)[\s-]*[789][01]\d(?:[\s-]*\d){7}\b/g;
const LONG_DIGIT_RUN_RE = /\b(?:\d[\s-]*){10,13}\b/g;

export function maskPublicContactInfo(raw: string): string {
  return raw
    .replace(PHONE_RE, "[contact removed]")
    .replace(LONG_DIGIT_RUN_RE, "[account removed]")
    .trim();
}

export function formatCommissionPercent(rate: number): string {
  return `${Math.round(rate * 1000) / 10}%`;
}

export function getListingTodayIsoUtc(): string {
  return new Date().toISOString().slice(0, 10);
}

const optionalQueryNumber = z
  .string()
  .trim()
  .optional()
  .transform((val) => {
    if (!val) return undefined;
    const num = Number(val);
    return Number.isFinite(num) && num >= 0 ? num : NaN;
  })
  .refine((val) => val === undefined || Number.isFinite(val), "Enter a valid number filter.");

const optionalQueryDate = z
  .string()
  .trim()
  .optional()
  .transform((val) => (val && val.length > 0 ? val : undefined))
  .refine((val) => val === undefined || isValidIsoDate(val), "Enter a valid date filter.");

export const marketplaceFilterSchema = z.object({
  q: z
    .string()
    .trim()
    .max(80)
    .optional()
    .transform((val) => (val && val.length > 0 ? val : undefined)),
  grade: z
    .string()
    .trim()
    .optional()
    .transform((val) => (val && val.length > 0 ? val : undefined))
    .refine(
      (val) => val === undefined || (HARVEST_GRADES as readonly string[]).includes(val),
      "Invalid grade filter.",
    )
    .transform((val) => val as HarvestGradeValue | undefined),
  state: z
    .string()
    .trim()
    .max(80)
    .optional()
    .transform((val) => (val && val.length > 0 ? val : undefined)),
  minQty: optionalQueryNumber,
  maxQty: optionalQueryNumber,
  minPrice: optionalQueryNumber,
  maxPrice: optionalQueryNumber,
  harvestFrom: optionalQueryDate,
  harvestTo: optionalQueryDate,
  sort: z.enum(["newest", "price_asc", "price_desc"]).optional().default("newest"),
});

export type MarketplaceFilterInput = z.infer<typeof marketplaceFilterSchema>;

// Strictly buyer-facing public catalog fields: NEVER includes phone, email, GPS, commission, or review notes.
export interface MarketplaceListingCard {
  id: string;
  cropName: string;
  grade: HarvestGradeValue;
  quantityAvailable: number;
  unit: string;
  pricePerUnitNgn: number;
  harvestWindowStart: string;
  harvestWindowEnd: string;
  state: string;
  lga: string;
  description: string;
  hasLivePhoto: boolean;
  photoUrl: string | null;
  photoCount: number;
  sellerDisplayName: string;
  createdAt: string;
}
