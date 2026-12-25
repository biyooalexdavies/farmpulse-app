import { z } from "zod";

export const CROP_SIZE_UNITS = ["acres", "hectares", "plots", "sqm"] as const;
export type CropSizeUnit = (typeof CROP_SIZE_UNITS)[number];

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function isValidCalendarDate(value: string): boolean {
  if (!ISO_DATE_RE.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime())) return false;
  if (parsed.toISOString().slice(0, 10) !== value) return false;
  const year = parsed.getUTCFullYear();
  const maxYear = new Date().getUTCFullYear() + 2;
  return year >= 1980 && year <= maxYear;
}

const optionalVarietySchema = z
  .string()
  .trim()
  .max(80, "Variety must be 80 characters or fewer.")
  .optional()
  .nullable()
  .transform((value) => (value && value.length > 0 ? value : null));

const plantingDateSchema = z
  .string()
  .trim()
  .refine(isValidCalendarDate, "Enter a valid planting date (YYYY-MM-DD).");

const optionalClientIdSchema = z.string().trim().uuid("Invalid offline client ID.").optional();

export const createCropPlotSchema = z.object({
  clientId: optionalClientIdSchema,
  cropName: z
    .string()
    .trim()
    .min(1, "Enter a crop name.")
    .max(80, "Crop name must be 80 characters or fewer."),
  variety: optionalVarietySchema,
  sizeValue: z
    .number()
    .finite("Enter a valid plot size.")
    .positive("Plot size must be greater than 0.")
    .max(100000, "Plot size is too large."),
  sizeUnit: z.enum(CROP_SIZE_UNITS, "Choose a valid size unit."),
  plantingDate: plantingDateSchema,
  state: z
    .string()
    .trim()
    .min(2, "Enter the state for this plot.")
    .max(80, "State must be 80 characters or fewer."),
  lga: z
    .string()
    .trim()
    .min(2, "Enter the LGA for this plot.")
    .max(80, "LGA must be 80 characters or fewer."),
});

export const updateCropPlotSchema = z
  .object({
    cropName: z
      .string()
      .trim()
      .min(1, "Enter a crop name.")
      .max(80, "Crop name must be 80 characters or fewer.")
      .optional(),
    variety: optionalVarietySchema,
    sizeValue: z
      .number()
      .finite("Enter a valid plot size.")
      .positive("Plot size must be greater than 0.")
      .max(100000, "Plot size is too large.")
      .optional(),
    sizeUnit: z.enum(CROP_SIZE_UNITS, "Choose a valid size unit.").optional(),
    plantingDate: plantingDateSchema.optional(),
    state: z
      .string()
      .trim()
      .min(2, "Enter the state for this plot.")
      .max(80, "State must be 80 characters or fewer.")
      .optional(),
    lga: z
      .string()
      .trim()
      .min(2, "Enter the LGA for this plot.")
      .max(80, "LGA must be 80 characters or fewer.")
      .optional(),
    archived: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "Provide at least one field to update.",
  });

export type CreateCropPlotInput = z.infer<typeof createCropPlotSchema>;
export type UpdateCropPlotInput = z.infer<typeof updateCropPlotSchema>;

export function parsePlantingDateUtc(isoDate: string): Date {
  return new Date(`${isoDate}T00:00:00.000Z`);
}

export function formatPlantingDateLabel(isoDate: string): string {
  const date = parsePlantingDateUtc(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

export interface PublicCropPlot {
  id: string;
  cropName: string;
  variety: string | null;
  sizeValue: number;
  sizeUnit: string;
  plantingDate: string;
  daysSincePlanting: number;
  state: string;
  lga: string;
  archivedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export function formatDaysSincePlanting(days: number): string {
  if (days < 0) {
    const ahead = Math.abs(days);
    return `Starts in ${ahead} day${ahead === 1 ? "" : "s"}`;
  }
  if (days === 0) return "Day 0 (planted today)";
  return `Day ${days} (${days} day${days === 1 ? "" : "s"} since planting)`;
}

export function getTodayIsoUtc(): string {
  return new Date().toISOString().slice(0, 10);
}

export const CROP_LOG_CATEGORIES = [
  "PLANTING",
  "WATERING",
  "FERTILIZER",
  "PEST",
  "SPRAY",
  "EXPENSE",
  "HARVEST",
  "OTHER",
] as const;

export type CropLogCategoryValue = (typeof CROP_LOG_CATEGORIES)[number];

export const CROP_LOG_CATEGORY_LABELS: Readonly<Record<CropLogCategoryValue, string>> = {
  PLANTING: "Planting",
  WATERING: "Watering",
  FERTILIZER: "Fertilizer",
  PEST: "Pest",
  SPRAY: "Spray",
  EXPENSE: "Expense",
  HARVEST: "Harvest",
  OTHER: "Other",
};

const optionalPositiveNumber = z
  .number()
  .finite("Enter a valid number.")
  .nonnegative("Amount cannot be negative.")
  .max(100_000_000, "Amount is too large.")
  .nullable()
  .optional();

export const createCropLogSchema = z.object({
  clientId: optionalClientIdSchema,
  plotId: z.string().trim().min(1, "Select a target plot."),
  category: z.enum(CROP_LOG_CATEGORIES, "Choose a valid log category."),
  summary: z
    .string()
    .trim()
    .min(2, "Enter a short summary of the activity.")
    .max(200, "Summary must be 200 characters or fewer."),
  amountNgn: optionalPositiveNumber,
  quantity: optionalPositiveNumber,
  unit: z
    .string()
    .trim()
    .max(40, "Unit must be 40 characters or fewer.")
    .nullable()
    .optional()
    .transform((value) => (value && value.length > 0 ? value : null)),
  loggedDate: plantingDateSchema,
  source: z.enum(["chat", "manual"]).optional().default("chat"),
  chatMessageId: z.string().trim().min(1).max(80).optional(),
});

export type CreateCropLogInput = z.infer<typeof createCropLogSchema>;

export const pendingCropLogCardSchema = z.object({
  category: z.enum(CROP_LOG_CATEGORIES),
  summary: z.string().trim().min(1).max(200),
  amountNgn: z.number().finite().nonnegative().nullable().optional(),
  quantity: z.number().finite().nonnegative().nullable().optional(),
  unit: z.string().trim().max(40).nullable().optional(),
  loggedDate: z.string().trim(),
  suggestedPlotId: z.string().trim().nullable().optional(),
  suggestedPlotName: z.string().trim().max(80).nullable().optional(),
  status: z.enum(["pending", "saved"]).default("pending"),
  savedLogId: z.string().trim().nullable().optional(),
});

export type PendingCropLogCard = z.infer<typeof pendingCropLogCardSchema>;

export interface PublicCropLog {
  id: string;
  plotId: string;
  plotCropName: string;
  category: CropLogCategoryValue;
  summary: string;
  amountNgn: number | null;
  quantity: number | null;
  unit: string | null;
  loggedDate: string;
  source: string;
  createdAt: string;
}

export function formatNgnAmount(amount: number): string {
  return `₦${amount.toLocaleString("en-NG", { maximumFractionDigits: 2 })}`;
}
