-- CreateEnum
CREATE TYPE "public"."HarvestGrade" AS ENUM ('GRADE_A', 'GRADE_B');

-- CreateEnum
CREATE TYPE "public"."HarvestListingStatus" AS ENUM ('ACTIVE', 'PENDING_REVIEW', 'PAUSED', 'SOLD_OUT');

-- CreateTable
-- F16: Live-Verified Harvest Listings (public catalog fields only; never exposes phone/email/GPS).
CREATE TABLE "public"."HarvestListing" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "plotId" TEXT,
    "cropName" TEXT NOT NULL,
    "grade" "public"."HarvestGrade" NOT NULL,
    "quantityAvailable" DOUBLE PRECISION NOT NULL,
    "unit" TEXT NOT NULL,
    "pricePerUnitNgn" DOUBLE PRECISION NOT NULL,
    "commissionRate" DOUBLE PRECISION NOT NULL DEFAULT 0.04,
    "netPayoutPerUnitNgn" DOUBLE PRECISION NOT NULL,
    "harvestWindowStart" TIMESTAMP(3) NOT NULL,
    "harvestWindowEnd" TIMESTAMP(3) NOT NULL,
    "state" TEXT NOT NULL,
    "lga" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "status" "public"."HarvestListingStatus" NOT NULL DEFAULT 'ACTIVE',
    "reviewReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "HarvestListing_pkey" PRIMARY KEY ("id")
);

-- CreateTable
-- Note: Listing photos are stored directly in Postgres while storageProvider = 'DATABASE' (R2 ready via objectKey).
CREATE TABLE "public"."HarvestListingPhoto" (
    "id" TEXT NOT NULL,
    "listingId" TEXT NOT NULL,
    "storageProvider" "public"."ImageStorageProvider" NOT NULL DEFAULT 'DATABASE',
    "objectKey" TEXT,
    "mimeType" TEXT NOT NULL,
    "sizeBytes" INTEGER NOT NULL,
    "width" INTEGER NOT NULL,
    "height" INTEGER NOT NULL,
    "isLiveCamera" BOOLEAN NOT NULL DEFAULT false,
    "sha256" TEXT NOT NULL,
    "data" BYTEA,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "HarvestListingPhoto_pkey" PRIMARY KEY ("id")
);

-- CreateTable
-- Internal admin price-anomaly reference table (strictly server-only; never exposed to AI chat).
CREATE TABLE "public"."ReferencePrice" (
    "id" TEXT NOT NULL,
    "cropKey" TEXT NOT NULL,
    "cropLabel" TEXT NOT NULL,
    "unit" TEXT NOT NULL,
    "referencePriceNgn" DOUBLE PRECISION NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ReferencePrice_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "HarvestListing_status_state_cropName_createdAt_idx" ON "public"."HarvestListing"("status", "state", "cropName", "createdAt");
CREATE INDEX "HarvestListing_userId_status_createdAt_idx" ON "public"."HarvestListing"("userId", "status", "createdAt");
CREATE INDEX "HarvestListingPhoto_listingId_createdAt_idx" ON "public"."HarvestListingPhoto"("listingId", "createdAt");
CREATE UNIQUE INDEX "ReferencePrice_cropKey_key" ON "public"."ReferencePrice"("cropKey");

-- AddForeignKey
ALTER TABLE "public"."HarvestListing" ADD CONSTRAINT "HarvestListing_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "public"."HarvestListing" ADD CONSTRAINT "HarvestListing_plotId_fkey" FOREIGN KEY ("plotId") REFERENCES "public"."CropPlot"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "public"."HarvestListingPhoto" ADD CONSTRAINT "HarvestListingPhoto_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "public"."HarvestListing"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Enable Row Level Security
ALTER TABLE "public"."HarvestListing" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."HarvestListingPhoto" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."ReferencePrice" ENABLE ROW LEVEL SECURITY;

-- Seed Top-20 Nigerian staple crop baseline reference prices (NGN per standard unit).
INSERT INTO "public"."ReferencePrice" ("id", "cropKey", "cropLabel", "unit", "referencePriceNgn", "updatedAt") VALUES
  ('ref_tomato', 'tomato', 'Tomato', 'crates', 18000, CURRENT_TIMESTAMP),
  ('ref_pepper', 'pepper', 'Pepper', 'bags', 32000, CURRENT_TIMESTAMP),
  ('ref_maize', 'maize', 'Maize', 'bags', 45000, CURRENT_TIMESTAMP),
  ('ref_rice', 'rice', 'Rice', 'bags', 75000, CURRENT_TIMESTAMP),
  ('ref_cassava', 'cassava', 'Cassava', 'bags', 18000, CURRENT_TIMESTAMP),
  ('ref_yam', 'yam', 'Yam', 'tubers', 3000, CURRENT_TIMESTAMP),
  ('ref_onion', 'onion', 'Onion', 'bags', 65000, CURRENT_TIMESTAMP),
  ('ref_beans', 'beans', 'Beans', 'bags', 95000, CURRENT_TIMESTAMP),
  ('ref_plantain', 'plantain', 'Plantain', 'bunches', 7500, CURRENT_TIMESTAMP),
  ('ref_okra', 'okra', 'Okra', 'baskets', 12000, CURRENT_TIMESTAMP),
  ('ref_soybean', 'soybean', 'Soybean', 'bags', 60000, CURRENT_TIMESTAMP),
  ('ref_groundnut', 'groundnut', 'Groundnut', 'bags', 70000, CURRENT_TIMESTAMP),
  ('ref_millet', 'millet', 'Millet', 'bags', 48000, CURRENT_TIMESTAMP),
  ('ref_sorghum', 'sorghum', 'Sorghum', 'bags', 46000, CURRENT_TIMESTAMP),
  ('ref_cocoa', 'cocoa', 'Cocoa', 'kg', 9000, CURRENT_TIMESTAMP),
  ('ref_palm_oil', 'palm oil', 'Palm Oil', 'liters', 2200, CURRENT_TIMESTAMP),
  ('ref_ginger', 'ginger', 'Ginger', 'bags', 85000, CURRENT_TIMESTAMP),
  ('ref_sweet_potato', 'sweet potato', 'Sweet Potato', 'bags', 22000, CURRENT_TIMESTAMP),
  ('ref_watermelon', 'watermelon', 'Watermelon', 'kg', 800, CURRENT_TIMESTAMP),
  ('ref_cabbage', 'cabbage', 'Cabbage', 'bags', 16000, CURRENT_TIMESTAMP)
ON CONFLICT ("cropKey") DO NOTHING;

