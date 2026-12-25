-- AlterTable
-- F8: Nullable unique clientId columns make offline IndexedDB sync retries idempotent.
-- Existing rows safely remain NULL; Postgres allows multiple NULLs under a UNIQUE index.
ALTER TABLE "public"."CropPlot" ADD COLUMN "clientId" TEXT;
ALTER TABLE "public"."CropLog" ADD COLUMN "clientId" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "CropPlot_clientId_key" ON "public"."CropPlot"("clientId");
CREATE UNIQUE INDEX "CropLog_clientId_key" ON "public"."CropLog"("clientId");

