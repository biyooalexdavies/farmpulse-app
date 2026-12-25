import type { Prisma } from "@/generated/prisma/client";
import { computeDaysSincePlanting, listUserCropPlots } from "@/lib/crops/plots";
import {
  formatDaysSincePlanting,
  formatNgnAmount,
  parsePlantingDateUtc,
  pendingCropLogCardSchema,
  type CreateCropLogInput,
  type CropLogCategoryValue,
  type PendingCropLogCard,
  type PublicCropLog,
} from "@/lib/crops/validation";
import { getPrismaClient } from "@/lib/prisma";

const MAX_RECENT_LOGS = 10;

interface CropLogWithPlot {
  id: string;
  plotId: string;
  category: CropLogCategoryValue;
  summary: string;
  amountNgn: number | null;
  quantity: number | null;
  unit: string | null;
  loggedDate: Date;
  source: string;
  createdAt: Date;
  plot: { cropName: string };
}

function serializeCropLog(row: CropLogWithPlot): PublicCropLog {
  return {
    id: row.id,
    plotId: row.plotId,
    plotCropName: row.plot.cropName,
    category: row.category,
    summary: row.summary,
    amountNgn: row.amountNgn,
    quantity: row.quantity,
    unit: row.unit,
    loggedDate: row.loggedDate.toISOString().slice(0, 10),
    source: row.source,
    createdAt: row.createdAt.toISOString(),
  };
}

export async function listUserRecentLogs(
  userId: string,
  opts: { plotId?: string; limit?: number } = {},
): Promise<PublicCropLog[]> {
  const prisma = getPrismaClient();
  const rows = await prisma.cropLog.findMany({
    where: {
      userId,
      ...(opts.plotId ? { plotId: opts.plotId } : {}),
    },
    orderBy: [{ loggedDate: "desc" }, { createdAt: "desc" }],
    take: Math.min(Math.max(opts.limit ?? MAX_RECENT_LOGS, 1), 50),
    include: { plot: { select: { cropName: true } } },
  });
  return rows.map((row) => serializeCropLog(row as CropLogWithPlot));
}

export async function createCropLogEntry(
  userId: string,
  input: CreateCropLogInput,
): Promise<PublicCropLog | "CLIENT_ID_CONFLICT" | null> {
  const prisma = getPrismaClient();
  if (input.clientId) {
    const existingLog = await prisma.cropLog.findUnique({
      where: { clientId: input.clientId },
      include: { plot: { select: { cropName: true } } },
    });
    if (existingLog) {
      return existingLog.userId === userId
        ? serializeCropLog(existingLog as CropLogWithPlot)
        : "CLIENT_ID_CONFLICT";
    }
  }

  const ownedPlot = await prisma.cropPlot.findFirst({
    where: { id: input.plotId, userId },
    select: { id: true, cropName: true },
  });
  if (!ownedPlot) return null;

  const created = await prisma.cropLog.create({
    data: {
      userId,
      clientId: input.clientId ?? null,
      plotId: ownedPlot.id,
      category: input.category,
      summary: input.summary,
      amountNgn: input.amountNgn ?? null,
      quantity: input.quantity ?? null,
      unit: input.unit ?? null,
      loggedDate: parsePlantingDateUtc(input.loggedDate),
      source: input.source,
    },
    include: { plot: { select: { cropName: true } } },
  });

  if (input.chatMessageId) {
    const message = await prisma.chatMessage.findFirst({
      where: {
        id: input.chatMessageId,
        role: "ASSISTANT",
        thread: { userId },
      },
      select: { id: true, pendingLogCard: true },
    });
    if (message?.pendingLogCard) {
      const parsed = pendingCropLogCardSchema.safeParse(message.pendingLogCard);
      if (parsed.success) {
        const updatedCard: PendingCropLogCard = {
          ...parsed.data,
          category: input.category,
          summary: input.summary,
          amountNgn: input.amountNgn ?? null,
          quantity: input.quantity ?? null,
          unit: input.unit ?? null,
          loggedDate: input.loggedDate,
          suggestedPlotId: ownedPlot.id,
          suggestedPlotName: ownedPlot.cropName,
          status: "saved",
          savedLogId: created.id,
        };
        await prisma.chatMessage.update({
          where: { id: message.id },
          data: { pendingLogCard: updatedCard as Prisma.InputJsonValue },
        });
      }
    }
  }

  return serializeCropLog(created as CropLogWithPlot);
}

export interface AiFarmContext {
  activePlotLines: string[];
  recentLogLines: string[];
  activePlots: Array<{
    id: string;
    cropName: string;
    variety: string | null;
    daysSincePlanting: number;
    state: string;
    lga: string;
  }>;
}

export async function loadAiFarmContext(userId: string): Promise<AiFarmContext> {
  const [plots, logs] = await Promise.all([
    listUserCropPlots(userId, false),
    listUserRecentLogs(userId, { limit: MAX_RECENT_LOGS }),
  ]);
  const now = new Date();

  const activePlotLines = plots.slice(0, 12).map((plot) => {
    const plantingDate = parsePlantingDateUtc(plot.plantingDate);
    const days = computeDaysSincePlanting(plantingDate, now);
    const variety = plot.variety ? ` (${plot.variety})` : "";
    return `${plot.cropName}${variety}: ${plot.sizeValue} ${plot.sizeUnit}, planted ${plot.plantingDate} — ${formatDaysSincePlanting(days)}, location ${plot.lga}, ${plot.state}`;
  });

  const recentLogLines = logs.map((log) => {
    const cost = log.amountNgn !== null ? `, cost ${formatNgnAmount(log.amountNgn)}` : "";
    const qty =
      log.quantity !== null ? `, qty ${log.quantity}${log.unit ? ` ${log.unit}` : ""}` : "";
    return `[${log.loggedDate}] ${log.plotCropName} (${log.category}): ${log.summary}${qty}${cost}`;
  });

  return {
    activePlotLines,
    recentLogLines,
    activePlots: plots.map((plot) => ({
      id: plot.id,
      cropName: plot.cropName,
      variety: plot.variety,
      daysSincePlanting: plot.daysSincePlanting,
      state: plot.state,
      lga: plot.lga,
    })),
  };
}
