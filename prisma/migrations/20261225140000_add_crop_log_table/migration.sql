-- CreateEnum
CREATE TYPE "public"."CropLogCategory" AS ENUM ('PLANTING', 'WATERING', 'FERTILIZER', 'PEST', 'SPRAY', 'EXPENSE', 'HARVEST', 'OTHER');

-- AlterTable
-- Persists F7 chat-to-log confirmation cards and their saved/dismissed state across reloads.
ALTER TABLE "public"."ChatMessage" ADD COLUMN "pendingLogCard" JSONB;

-- CreateTable
-- F7: Chat-to-Log Activity and Input Recording.
CREATE TABLE "public"."CropLog" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "plotId" TEXT NOT NULL,
    "category" "public"."CropLogCategory" NOT NULL,
    "summary" TEXT NOT NULL,
    "amountNgn" DOUBLE PRECISION,
    "quantity" DOUBLE PRECISION,
    "unit" TEXT,
    "loggedDate" TIMESTAMP(3) NOT NULL,
    "source" TEXT NOT NULL DEFAULT 'chat',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CropLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "CropLog_userId_loggedDate_idx" ON "public"."CropLog"("userId", "loggedDate");

-- CreateIndex
CREATE INDEX "CropLog_plotId_loggedDate_idx" ON "public"."CropLog"("plotId", "loggedDate");

-- AddForeignKey
ALTER TABLE "public"."CropLog" ADD CONSTRAINT "CropLog_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."CropLog" ADD CONSTRAINT "CropLog_plotId_fkey" FOREIGN KEY ("plotId") REFERENCES "public"."CropPlot"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Enable Row Level Security
ALTER TABLE "public"."CropLog" ENABLE ROW LEVEL SECURITY;

