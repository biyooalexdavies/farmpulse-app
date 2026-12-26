import crypto from "node:crypto";
import type { Prisma } from "@/generated/prisma/client";
import type { AiClassification } from "@/lib/ai/classifier";
import type { GeminiHistoryTurn } from "@/lib/ai/client";
import {
  escalationCardSchema,
  groundingSourceSchema,
  type AiChatImageInput,
  type EscalationCard,
  type GroundingSource,
} from "@/lib/ai/validation";
import { pendingCropLogCardSchema, type PendingCropLogCard } from "@/lib/crops/validation";
import { getPrismaClient } from "@/lib/prisma";

const TX_OPTIONS = { maxWait: 10_000, timeout: 15_000 };
const MAX_TITLE_LENGTH = 60;
const MAX_CONTEXT_TURNS = 6;

export interface ChatThreadSummary {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
}

export interface PersistedChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  imageUrl: string | null;
  model: string | null;
  blocked: boolean;
  requiresAgeConfirmation: boolean;
  originalPrompt: string | null;
  safetyReason: string | null;
  pendingLogCard: PendingCropLogCard | null;
  groundingSources: GroundingSource[];
  escalationCard: EscalationCard | null;
  createdAt: string;
}

export interface PersistExchangeInput {
  userId: string;
  threadId?: string;
  userMessage: string;
  assistantReply: string;
  uploadedImage?: AiChatImageInput;
  model?: string;
  classification?: AiClassification;
  selectedTier?: "flash" | "long";
  blocked?: boolean;
  requiresAgeConfirmation?: boolean;
  originalPrompt?: string;
  safetyReason?: string;
  pendingLogCard?: PendingCropLogCard | null;
  groundingSources?: GroundingSource[];
  escalationCard?: EscalationCard | null;
}

export interface PersistExchangeResult {
  threadId: string;
  threadTitle: string;
  userMessageId: string;
  assistantMessageId: string;
  imageUrl?: string;
}

export function deriveThreadTitle(message: string): string {
  const cleaned = message.replace(/\s+/g, " ").trim();
  if (cleaned.length <= MAX_TITLE_LENGTH) {
    return cleaned || "New farm chat";
  }
  return `${cleaned.slice(0, MAX_TITLE_LENGTH - 1).trimEnd()}…`;
}

export async function listUserThreads(userId: string, limit = 20): Promise<ChatThreadSummary[]> {
  const prisma = getPrismaClient();
  const rows = await prisma.chatThread.findMany({
    where: { userId },
    orderBy: { updatedAt: "desc" },
    take: limit,
    select: { id: true, title: true, createdAt: true, updatedAt: true },
  });

  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }));
}

export async function getUserThreadMessages(
  userId: string,
  threadId: string,
  limit = 60,
): Promise<{ thread: ChatThreadSummary; messages: PersistedChatMessage[] } | null> {
  const prisma = getPrismaClient();
  const thread = await prisma.chatThread.findFirst({
    where: { id: threadId, userId },
    select: { id: true, title: true, createdAt: true, updatedAt: true },
  });
  if (!thread) return null;

  const rows = await prisma.chatMessage.findMany({
    where: { threadId: thread.id },
    orderBy: { createdAt: "asc" },
    take: limit,
    include: {
      // Only select the image ID here so raw BYTEA blobs are never loaded into JSON responses.
      image: { select: { id: true } },
    },
  });

  return {
    thread: {
      id: thread.id,
      title: thread.title,
      createdAt: thread.createdAt.toISOString(),
      updatedAt: thread.updatedAt.toISOString(),
    },
    messages: rows.map((row) => {
      const cardParsed = row.pendingLogCard
        ? pendingCropLogCardSchema.safeParse(row.pendingLogCard)
        : null;
      const sourcesParsed = Array.isArray(row.groundingSources)
        ? row.groundingSources
            .map((entry) => groundingSourceSchema.safeParse(entry))
            .filter((res): res is { success: true; data: GroundingSource } => res.success)
            .map((res) => res.data)
        : [];
      const escalationParsed = row.escalationCard
        ? escalationCardSchema.safeParse(row.escalationCard)
        : null;
      return {
        id: row.id,
        role: row.role === "USER" ? "user" : "assistant",
        content: row.content,
        imageUrl: row.image ? `/api/ai/images/${row.image.id}` : null,
        model: row.model,
        blocked: row.blocked,
        requiresAgeConfirmation: row.requiresAgeConfirmation,
        originalPrompt: row.originalPrompt,
        safetyReason: row.safetyReason,
        pendingLogCard: cardParsed?.success ? cardParsed.data : null,
        groundingSources: sourcesParsed,
        escalationCard: escalationParsed?.success ? escalationParsed.data : null,
        createdAt: row.createdAt.toISOString(),
      };
    }),
  };
}

export async function verifyThreadOwnership(
  userId: string,
  threadId: string,
): Promise<{ id: string; title: string } | null> {
  const prisma = getPrismaClient();
  return prisma.chatThread.findFirst({
    where: { id: threadId, userId },
    select: { id: true, title: true },
  });
}

export async function countRecentClarifyingTurns(
  userId: string,
  threadId: string,
): Promise<number> {
  const prisma = getPrismaClient();
  const owned = await prisma.chatThread.findFirst({
    where: { id: threadId, userId },
    select: { id: true },
  });
  if (!owned) return 0;

  const recent = await prisma.chatMessage.findMany({
    where: {
      threadId,
      role: "ASSISTANT",
      blocked: false,
      requiresAgeConfirmation: false,
    },
    orderBy: { createdAt: "desc" },
    take: 4,
    select: { content: true, escalationCard: true },
  });

  let count = 0;
  for (const row of recent) {
    if (row.escalationCard) break;
    const questionCount = (row.content.match(/\?/g) ?? []).length;
    if (questionCount >= 1 && questionCount <= 3) {
      count += 1;
    } else {
      break;
    }
  }
  return count;
}

export async function getRecentHistoryTurns(
  userId: string,
  threadId: string,
): Promise<GeminiHistoryTurn[]> {
  const prisma = getPrismaClient();
  const owned = await prisma.chatThread.findFirst({
    where: { id: threadId, userId },
    select: { id: true },
  });
  if (!owned) return [];

  const rows = await prisma.chatMessage.findMany({
    where: { threadId, blocked: false, requiresAgeConfirmation: false },
    orderBy: { createdAt: "desc" },
    take: MAX_CONTEXT_TURNS,
    select: { role: true, content: true },
  });

  return rows.reverse().map((row) => ({
    role: row.role === "USER" ? "user" : "model",
    text: row.content,
  }));
}

export async function persistChatExchange(
  input: PersistExchangeInput,
): Promise<PersistExchangeResult> {
  const prisma = getPrismaClient();
  const now = new Date();
  const assistantTime = new Date(now.getTime() + 1);
  const imageBuffer = input.uploadedImage
    ? Buffer.from(input.uploadedImage.dataBase64, "base64")
    : null;
  const imageHash = imageBuffer
    ? crypto.createHash("sha256").update(imageBuffer).digest("hex")
    : null;

  return prisma.$transaction(async (tx) => {
    let threadId = input.threadId;
    let threadTitle = deriveThreadTitle(input.userMessage);

    if (threadId) {
      const existing = await tx.chatThread.findFirst({
        where: { id: threadId, userId: input.userId },
        select: { id: true, title: true },
      });
      if (!existing) {
        throw new Error("THREAD_NOT_FOUND");
      }
      threadTitle = existing.title;
      await tx.chatThread.update({
        where: { id: existing.id },
        data: { updatedAt: assistantTime },
      });
    } else {
      const created = await tx.chatThread.create({
        data: {
          userId: input.userId,
          title: threadTitle,
          createdAt: now,
          updatedAt: assistantTime,
        },
        select: { id: true, title: true },
      });
      threadId = created.id;
      threadTitle = created.title;
    }

    const userMsg = await tx.chatMessage.create({
      data: {
        threadId,
        role: "USER",
        content: input.userMessage,
        createdAt: now,
      },
      select: { id: true },
    });

    let imageUrl: string | undefined;
    if (input.uploadedImage && imageBuffer && imageHash) {
      // Stored directly in Postgres while storageProvider = DATABASE (R2 migration ready via objectKey).
      const savedImage = await tx.uploadedImage.create({
        data: {
          userId: input.userId,
          chatMessageId: userMsg.id,
          storageProvider: "DATABASE",
          mimeType: input.uploadedImage.mimeType,
          sizeBytes: imageBuffer.byteLength,
          width: input.uploadedImage.width,
          height: input.uploadedImage.height,
          originalName: input.uploadedImage.originalName ?? null,
          sha256: imageHash,
          data: new Uint8Array(imageBuffer),
        },
        select: { id: true },
      });
      imageUrl = `/api/ai/images/${savedImage.id}`;
    }

    const assistantMsg = await tx.chatMessage.create({
      data: {
        threadId,
        role: "ASSISTANT",
        content: input.assistantReply,
        model: input.model ?? null,
        classifierModel: input.classification?.classifierModel ?? null,
        complexity: input.classification?.complexity ?? null,
        category: input.classification?.category ?? null,
        selectedTier: input.selectedTier ?? null,
        blocked: Boolean(input.blocked),
        requiresAgeConfirmation: Boolean(input.requiresAgeConfirmation),
        originalPrompt: input.requiresAgeConfirmation ? (input.originalPrompt ?? null) : null,
        safetyReason: input.safetyReason ?? null,
        ...(input.pendingLogCard
          ? { pendingLogCard: input.pendingLogCard as Prisma.InputJsonValue }
          : {}),
        ...(input.groundingSources && input.groundingSources.length > 0
          ? { groundingSources: input.groundingSources as unknown as Prisma.InputJsonValue }
          : {}),
        ...(input.escalationCard
          ? { escalationCard: input.escalationCard as Prisma.InputJsonValue }
          : {}),
        createdAt: assistantTime,
      },
      select: { id: true },
    });

    return {
      threadId,
      threadTitle,
      userMessageId: userMsg.id,
      assistantMessageId: assistantMsg.id,
      ...(imageUrl ? { imageUrl } : {}),
    };
  }, TX_OPTIONS);
}
