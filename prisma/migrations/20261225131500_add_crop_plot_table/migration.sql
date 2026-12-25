-- CreateTable
-- F6: Multi-Crop Plot Registration (Any Crop).
-- Stores user-entered crop plots for Crop Tracker and future F4/F7/F8/F16 workflows.
CREATE TABLE "public"."CropPlot" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "cropName" TEXT NOT NULL,
    "variety" TEXT,
    "sizeValue" DOUBLE PRECISION NOT NULL,
    "sizeUnit" TEXT NOT NULL,
    "plantingDate" TIMESTAMP(3) NOT NULL,
    "state" TEXT NOT NULL,
    "lga" TEXT NOT NULL,
    "archivedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CropPlot_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "CropPlot_userId_archivedAt_createdAt_idx" ON "public"."CropPlot"("userId", "archivedAt", "createdAt");

-- AddForeignKey
ALTER TABLE "public"."CropPlot" ADD CONSTRAINT "CropPlot_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Enable Row Level Security
ALTER TABLE "public"."CropPlot" ENABLE ROW LEVEL SECURITY;

