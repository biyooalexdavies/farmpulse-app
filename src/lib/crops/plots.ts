import type { CropPlot } from "@/generated/prisma/client";
import { getPrismaClient } from "@/lib/prisma";
import {
  formatDaysSincePlanting,
  parsePlantingDateUtc,
  type CreateCropPlotInput,
  type PublicCropPlot,
  type UpdateCropPlotInput,
} from "@/lib/crops/validation";

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export { formatDaysSincePlanting, type PublicCropPlot };

export function computeDaysSincePlanting(plantingDate: Date, now: Date = new Date()): number {
  const startUtc = Date.UTC(
    plantingDate.getUTCFullYear(),
    plantingDate.getUTCMonth(),
    plantingDate.getUTCDate(),
  );
  const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return Math.floor((todayUtc - startUtc) / MS_PER_DAY);
}

export function serializeCropPlot(row: CropPlot, now: Date = new Date()): PublicCropPlot {
  return {
    id: row.id,
    cropName: row.cropName,
    variety: row.variety,
    sizeValue: row.sizeValue,
    sizeUnit: row.sizeUnit,
    plantingDate: row.plantingDate.toISOString().slice(0, 10),
    daysSincePlanting: computeDaysSincePlanting(row.plantingDate, now),
    state: row.state,
    lga: row.lga,
    archivedAt: row.archivedAt ? row.archivedAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function listUserCropPlots(
  userId: string,
  includeArchived = false,
): Promise<PublicCropPlot[]> {
  const prisma = getPrismaClient();
  const rows = await prisma.cropPlot.findMany({
    where: {
      userId,
      ...(includeArchived ? {} : { archivedAt: null }),
    },
    orderBy: [{ archivedAt: "asc" }, { plantingDate: "desc" }, { createdAt: "desc" }],
    take: 100,
  });
  const now = new Date();
  return rows.map((row) => serializeCropPlot(row, now));
}

export async function getUserCropPlot(
  userId: string,
  plotId: string,
): Promise<PublicCropPlot | null> {
  const prisma = getPrismaClient();
  const row = await prisma.cropPlot.findFirst({
    where: { id: plotId, userId },
  });
  return row ? serializeCropPlot(row) : null;
}

export async function createCropPlot(
  userId: string,
  input: CreateCropPlotInput,
): Promise<PublicCropPlot | "CLIENT_ID_CONFLICT"> {
  const prisma = getPrismaClient();
  if (input.clientId) {
    const existing = await prisma.cropPlot.findUnique({ where: { clientId: input.clientId } });
    if (existing) {
      return existing.userId === userId ? serializeCropPlot(existing) : "CLIENT_ID_CONFLICT";
    }
  }
  const row = await prisma.cropPlot.create({
    data: {
      userId,
      clientId: input.clientId ?? null,
      cropName: input.cropName,
      variety: input.variety ?? null,
      sizeValue: input.sizeValue,
      sizeUnit: input.sizeUnit,
      plantingDate: parsePlantingDateUtc(input.plantingDate),
      state: input.state,
      lga: input.lga,
    },
  });
  return serializeCropPlot(row);
}

export async function updateCropPlot(
  userId: string,
  plotId: string,
  input: UpdateCropPlotInput,
): Promise<PublicCropPlot | null> {
  const prisma = getPrismaClient();
  const existing = await prisma.cropPlot.findFirst({
    where: { id: plotId, userId },
    select: { id: true },
  });
  if (!existing) return null;

  const row = await prisma.cropPlot.update({
    where: { id: existing.id },
    data: {
      ...(input.cropName !== undefined ? { cropName: input.cropName } : {}),
      ...(input.variety !== undefined ? { variety: input.variety } : {}),
      ...(input.sizeValue !== undefined ? { sizeValue: input.sizeValue } : {}),
      ...(input.sizeUnit !== undefined ? { sizeUnit: input.sizeUnit } : {}),
      ...(input.plantingDate !== undefined
        ? { plantingDate: parsePlantingDateUtc(input.plantingDate) }
        : {}),
      ...(input.state !== undefined ? { state: input.state } : {}),
      ...(input.lga !== undefined ? { lga: input.lga } : {}),
      ...(input.archived !== undefined ? { archivedAt: input.archived ? new Date() : null } : {}),
    },
  });
  return serializeCropPlot(row);
}
