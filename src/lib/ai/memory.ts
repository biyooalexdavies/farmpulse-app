import type { ExtractedAiMetadata, FarmerExpertise } from "@/lib/ai/prompts";
import { getPrismaClient } from "@/lib/prisma";

const MAX_NOTED_CONCERNS = 12;
const VALID_EXPERTISE = new Set<FarmerExpertise>([
  "unknown",
  "beginner",
  "experienced_smallholder",
  "commercial",
]);

export interface UserAiMemorySnapshot {
  id: string;
  state: string | null;
  lga: string | null;
  farmerExpertise: string;
  notedConcerns: string[];
}

export function normalizeFarmerExpertise(value: string | null | undefined): FarmerExpertise {
  if (value && VALID_EXPERTISE.has(value as FarmerExpertise)) {
    return value as FarmerExpertise;
  }
  return "unknown";
}

export function mergeNotedConcerns(
  existing: readonly string[],
  incoming: readonly string[],
): string[] {
  const seen = new Set<string>();
  const merged: string[] = [];

  for (const raw of [...incoming, ...existing]) {
    const tag = raw.trim().toLowerCase().slice(0, 60);
    if (!tag || seen.has(tag)) continue;
    seen.add(tag);
    merged.push(tag);
    if (merged.length >= MAX_NOTED_CONCERNS) break;
  }

  return merged;
}

export function computeAiMemoryUpdate(
  user: UserAiMemorySnapshot,
  metadata: ExtractedAiMetadata,
): { state?: string; lga?: string; farmerExpertise?: string; notedConcerns?: string[] } | null {
  const data: {
    state?: string;
    lga?: string;
    farmerExpertise?: string;
    notedConcerns?: string[];
  } = {};

  // Only fill missing location fields so onboarding values are never overwritten silently.
  const nextState = metadata.detected_location?.state?.trim();
  const nextLga = metadata.detected_location?.lga?.trim();
  if (!user.state && nextState) data.state = nextState;
  if (!user.lga && nextLga) data.lga = nextLga;

  const nextExpertise = metadata.detected_expertise?.level;
  if (nextExpertise && nextExpertise !== user.farmerExpertise) {
    data.farmerExpertise = nextExpertise;
  }

  if (metadata.noted_concerns && metadata.noted_concerns.length > 0) {
    const merged = mergeNotedConcerns(user.notedConcerns, metadata.noted_concerns);
    const changed =
      merged.length !== user.notedConcerns.length ||
      merged.some((tag, index) => tag !== user.notedConcerns[index]);
    if (changed) {
      data.notedConcerns = merged;
    }
  }

  return Object.keys(data).length > 0 ? data : null;
}

export async function persistAiProfileMetadata(
  user: UserAiMemorySnapshot,
  metadata: ExtractedAiMetadata | undefined,
): Promise<void> {
  if (!metadata) return;
  const updateData = computeAiMemoryUpdate(user, metadata);
  if (!updateData) return;

  try {
    const prisma = getPrismaClient();
    await prisma.user.update({
      where: { id: user.id },
      data: updateData,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "unknown error";
    console.error("[FarmPulse AI] Could not persist profile metadata:", message);
  }
}
