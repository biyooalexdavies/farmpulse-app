-- CreateTable
-- Note: Raw voice audio is stored directly in Postgres ("data" BYTEA) while storageProvider = 'DATABASE'.
-- "objectKey" is reserved for future Cloudflare R2 object storage.
-- "deleteAt" enforces the PRD 24-hour raw-audio deletion window via scheduled cleanup.
CREATE TABLE "public"."VoiceRecording" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "storageProvider" "public"."ImageStorageProvider" NOT NULL DEFAULT 'DATABASE',
    "objectKey" TEXT,
    "mimeType" TEXT NOT NULL,
    "sizeBytes" INTEGER NOT NULL,
    "durationSeconds" DOUBLE PRECISION NOT NULL,
    "transcript" TEXT,
    "model" TEXT,
    "sha256" TEXT NOT NULL,
    "data" BYTEA,
    "deleteAt" TIMESTAMP(3) NOT NULL,
    "purgedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "VoiceRecording_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "VoiceRecording_userId_createdAt_idx" ON "public"."VoiceRecording"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "VoiceRecording_deleteAt_idx" ON "public"."VoiceRecording"("deleteAt");

-- AddForeignKey
ALTER TABLE "public"."VoiceRecording" ADD CONSTRAINT "VoiceRecording_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Enable Row Level Security
ALTER TABLE "public"."VoiceRecording" ENABLE ROW LEVEL SECURITY;

