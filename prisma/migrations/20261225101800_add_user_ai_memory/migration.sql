-- AlterTable
ALTER TABLE "public"."User"
ADD COLUMN "farmerExpertise" TEXT NOT NULL DEFAULT 'unknown',
ADD COLUMN "notedConcerns" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];

