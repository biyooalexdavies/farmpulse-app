-- CreateEnum
CREATE TYPE "public"."ImageStorageProvider" AS ENUM ('DATABASE', 'R2');

-- CreateTable
-- Note: Images are stored directly in Postgres ("data" BYTEA) while storageProvider = 'DATABASE'.
-- "objectKey" is reserved for future migration to Cloudflare R2 object storage.
CREATE TABLE "public"."UploadedImage" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "chatMessageId" TEXT,
    "storageProvider" "public"."ImageStorageProvider" NOT NULL DEFAULT 'DATABASE',
    "objectKey" TEXT,
    "mimeType" TEXT NOT NULL,
    "sizeBytes" INTEGER NOT NULL,
    "width" INTEGER NOT NULL,
    "height" INTEGER NOT NULL,
    "originalName" TEXT,
    "sha256" TEXT NOT NULL,
    "data" BYTEA,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UploadedImage_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "UploadedImage_chatMessageId_key" ON "public"."UploadedImage"("chatMessageId");

-- CreateIndex
CREATE INDEX "UploadedImage_userId_createdAt_idx" ON "public"."UploadedImage"("userId", "createdAt");

-- AddForeignKey
ALTER TABLE "public"."UploadedImage" ADD CONSTRAINT "UploadedImage_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."UploadedImage" ADD CONSTRAINT "UploadedImage_chatMessageId_fkey" FOREIGN KEY ("chatMessageId") REFERENCES "public"."ChatMessage"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Enable Row Level Security
ALTER TABLE "public"."UploadedImage" ENABLE ROW LEVEL SECURITY;

