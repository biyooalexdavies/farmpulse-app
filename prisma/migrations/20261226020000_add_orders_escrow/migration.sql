-- CreateEnum
CREATE TYPE "public"."OrderStatus" AS ENUM ('AWAITING_PAYMENT', 'ESCROW_FUNDED', 'CONFIRMED_FOR_PICKUP', 'CANCELLED_REFUNDED');

-- CreateEnum
CREATE TYPE "public"."DeliveryMode" AS ENUM ('BOOKED_LOGISTICS', 'SELF_PICKUP');

-- CreateEnum
CREATE TYPE "public"."CropPerishability" AS ENUM ('PERISHABLE', 'DRY');

-- CreateEnum
CREATE TYPE "public"."EscrowEntryType" AS ENUM ('HOLD', 'REFUND');

-- CreateTable
-- F18: Orders & immutable escrow hold/refund tracking with 6h/12h farmer confirmation windows.
CREATE TABLE "public"."Order" (
    "id" TEXT NOT NULL,
    "idempotencyKey" TEXT NOT NULL,
    "listingId" TEXT NOT NULL,
    "buyerId" TEXT NOT NULL,
    "farmerId" TEXT NOT NULL,
    "cropName" TEXT NOT NULL,
    "quantityOrdered" DOUBLE PRECISION NOT NULL,
    "unit" TEXT NOT NULL,
    "unitPriceNgn" DOUBLE PRECISION NOT NULL,
    "cropSubtotalNgn" DOUBLE PRECISION NOT NULL,
    "deliveryFeeNgn" DOUBLE PRECISION NOT NULL,
    "platformFeeNgn" DOUBLE PRECISION NOT NULL,
    "totalChargedNgn" DOUBLE PRECISION NOT NULL,
    "deliveryMode" "public"."DeliveryMode" NOT NULL,
    "perishability" "public"."CropPerishability" NOT NULL,
    "status" "public"."OrderStatus" NOT NULL DEFAULT 'AWAITING_PAYMENT',
    "paymentRef" TEXT,
    "webhookEventId" TEXT,
    "confirmationDeadlineAt" TIMESTAMP(3),
    "confirmedAt" TIMESTAMP(3),
    "cancelledAt" TIMESTAMP(3),
    "cancelReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Order_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."EscrowLedgerEntry" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "type" "public"."EscrowEntryType" NOT NULL,
    "amountNgn" DOUBLE PRECISION NOT NULL,
    "reference" TEXT NOT NULL,
    "note" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "EscrowLedgerEntry_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Order_idempotencyKey_key" ON "public"."Order"("idempotencyKey");
CREATE UNIQUE INDEX "Order_webhookEventId_key" ON "public"."Order"("webhookEventId");
CREATE INDEX "Order_buyerId_createdAt_idx" ON "public"."Order"("buyerId", "createdAt");
CREATE INDEX "Order_farmerId_status_createdAt_idx" ON "public"."Order"("farmerId", "status", "createdAt");
CREATE INDEX "Order_status_confirmationDeadlineAt_idx" ON "public"."Order"("status", "confirmationDeadlineAt");
CREATE UNIQUE INDEX "EscrowLedgerEntry_reference_key" ON "public"."EscrowLedgerEntry"("reference");
CREATE INDEX "EscrowLedgerEntry_orderId_createdAt_idx" ON "public"."EscrowLedgerEntry"("orderId", "createdAt");

-- AddForeignKey
ALTER TABLE "public"."Order" ADD CONSTRAINT "Order_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "public"."HarvestListing"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "public"."Order" ADD CONSTRAINT "Order_buyerId_fkey" FOREIGN KEY ("buyerId") REFERENCES "public"."User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "public"."Order" ADD CONSTRAINT "Order_farmerId_fkey" FOREIGN KEY ("farmerId") REFERENCES "public"."User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "public"."EscrowLedgerEntry" ADD CONSTRAINT "EscrowLedgerEntry_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "public"."Order"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Enable Row Level Security
ALTER TABLE "public"."Order" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."EscrowLedgerEntry" ENABLE ROW LEVEL SECURITY;

