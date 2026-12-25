import { z } from "zod";

export const DEFAULT_GEMINI_MODEL_CLASSIFIER = "gemini-3.5-flash-lite";
export const DEFAULT_GEMINI_MODEL_FLASH = "gemini-3.5-flash-lite";
export const DEFAULT_GEMINI_MODEL_LONG = "gemini-4-hydrogen";
export const FALLBACK_GEMINI_MODEL = "gemini-3.1-flash-lite";

export type GeminiModelTier = "classifier" | "flash" | "long";

const geminiEnvSchema = z.object({
  GEMINI_API_KEY: z.string().trim().min(1, { error: "GEMINI_API_KEY is required." }),
  GEMINI_MODEL_CLASSIFIER: z.string().trim().min(1).default(DEFAULT_GEMINI_MODEL_CLASSIFIER),
  GEMINI_MODEL_FLASH: z.string().trim().min(1).default(DEFAULT_GEMINI_MODEL_FLASH),
  GEMINI_MODEL_LONG: z.string().trim().min(1).default(DEFAULT_GEMINI_MODEL_LONG),
});

export interface GeminiConfig {
  apiKey: string;
  classifierModel: string;
  flashModel: string;
  longModel: string;
}

export type GeminiConfigResult = { ok: true; data: GeminiConfig } | { ok: false; error: string };

function assertServerOnly(): void {
  if (typeof window !== "undefined") {
    throw new Error("Gemini AI configuration can only be accessed on the server.");
  }
}

export function getGeminiConfig(): GeminiConfigResult {
  assertServerOnly();
  const parsed = geminiEnvSchema.safeParse({
    GEMINI_API_KEY: process.env.GEMINI_API_KEY,
    GEMINI_MODEL_CLASSIFIER: process.env.GEMINI_MODEL_CLASSIFIER || DEFAULT_GEMINI_MODEL_CLASSIFIER,
    GEMINI_MODEL_FLASH: process.env.GEMINI_MODEL_FLASH || DEFAULT_GEMINI_MODEL_FLASH,
    GEMINI_MODEL_LONG: process.env.GEMINI_MODEL_LONG || DEFAULT_GEMINI_MODEL_LONG,
  });

  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message ?? "Gemini configuration is incomplete.";
    return { ok: false, error: message };
  }

  return {
    ok: true,
    data: {
      apiKey: parsed.data.GEMINI_API_KEY,
      classifierModel: parsed.data.GEMINI_MODEL_CLASSIFIER,
      flashModel: parsed.data.GEMINI_MODEL_FLASH,
      longModel: parsed.data.GEMINI_MODEL_LONG,
    },
  };
}

export function isGeminiConfigured(): boolean {
  return getGeminiConfig().ok;
}

export function resolveGeminiModel(tier: GeminiModelTier): string {
  assertServerOnly();
  if (tier === "classifier") {
    return process.env.GEMINI_MODEL_CLASSIFIER?.trim() || DEFAULT_GEMINI_MODEL_CLASSIFIER;
  }
  if (tier === "long") {
    return process.env.GEMINI_MODEL_LONG?.trim() || DEFAULT_GEMINI_MODEL_LONG;
  }
  return process.env.GEMINI_MODEL_FLASH?.trim() || DEFAULT_GEMINI_MODEL_FLASH;
}
