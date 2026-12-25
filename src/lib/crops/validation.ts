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

export const createCropPlotSchema = z.object({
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
