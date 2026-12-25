import crypto from "node:crypto";
import type { TranscribeAudioInput } from "@/lib/ai/transcribe";
import { getPrismaClient } from "@/lib/prisma";

export const VOICE_RETENTION_MS = 24 * 60 * 60 * 1000;

export interface PersistVoiceInput {
  userId: string;
  audio: TranscribeAudioInput;
  transcript: string;
  model: string;
}

export interface PersistVoiceResult {
  id: string;
  deleteAt: string;
}

export async function persistVoiceRecording(input: PersistVoiceInput): Promise<PersistVoiceResult> {
  const prisma = getPrismaClient();
  const buffer = Buffer.from(input.audio.dataBase64, "base64");
  const sha256 = crypto.createHash("sha256").update(buffer).digest("hex");
  const deleteAt = new Date(Date.now() + VOICE_RETENTION_MS);

  // Stored directly in Postgres while storageProvider = DATABASE (R2 migration ready via objectKey).
  const record = await prisma.voiceRecording.create({
    data: {
      userId: input.userId,
      storageProvider: "DATABASE",
      mimeType: input.audio.mimeType,
      sizeBytes: buffer.byteLength,
      durationSeconds: input.audio.durationSeconds,
      transcript: input.transcript,
      model: input.model,
      sha256,
      data: new Uint8Array(buffer),
      deleteAt,
    },
    select: { id: true, deleteAt: true },
  });

  return { id: record.id, deleteAt: record.deleteAt.toISOString() };
}

/**
 * Purges raw audio bytes from expired recordings (intended for a scheduled cron job,
 * never an in-memory setTimeout/setInterval timer).
 */
export async function purgeExpiredVoiceRecordings(now = new Date()): Promise<number> {
  const prisma = getPrismaClient();
  const result = await prisma.voiceRecording.updateMany({
    where: {
      deleteAt: { lte: now },
      purgedAt: null,
      data: { not: null },
    },
    data: {
      data: null,
      purgedAt: now,
    },
  });
  return result.count;
}
