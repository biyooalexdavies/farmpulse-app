import { GoogleGenAI } from "@google/genai";
import { FALLBACK_GEMINI_MODEL, getGeminiConfig, type GeminiModelTier } from "@/lib/ai/config";

export interface GeminiHistoryTurn {
  role: "user" | "model";
  text: string;
}

export interface GeminiInlineImage {
  mimeType: "image/png" | "image/webp" | "image/jpeg";
  dataBase64: string;
}

export interface GeminiTextRequest {
  input: string;
  image?: GeminiInlineImage;
  history?: readonly GeminiHistoryTurn[];
  tier?: GeminiModelTier;
  systemInstruction?: string;
  maxOutputTokens?: number;
  thinkingLevel?: "low" | "medium" | "high" | "xhigh";
  store?: boolean;
  timeoutMs?: number;
}

export type GeminiTextResult =
  | { ok: true; text: string; model: string; interactionId?: string }
  | { ok: false; error: string; status?: number };

let cachedClient: GoogleGenAI | null = null;
let cachedApiKey: string | null = null;

export function getOrCreateGeminiClient(apiKey: string): GoogleGenAI {
  if (!cachedClient || cachedApiKey !== apiKey) {
    cachedClient = new GoogleGenAI({ apiKey });
    cachedApiKey = apiKey;
  }
  return cachedClient;
}

function classifyGeminiErrorStatus(message: string): 429 | 502 | 503 | 504 {
  if (/\b429\b|quota|rate limit/i.test(message)) return 429;
  if (/\b503\b|high demand|unavailable|overloaded/i.test(message)) return 503;
  if (/timeout|timed out|abort/i.test(message)) return 504;
  return 502;
}

function buildModelOrder(tier: GeminiModelTier, flashModel: string, longModel: string): string[] {
  const ordered =
    tier === "long"
      ? [longModel, flashModel, FALLBACK_GEMINI_MODEL]
      : [flashModel, FALLBACK_GEMINI_MODEL, longModel];
  return [...new Set(ordered)];
}

export async function generateGeminiText(request: GeminiTextRequest): Promise<GeminiTextResult> {
  const configResult = getGeminiConfig();
  if (!configResult.ok) {
    return { ok: false, error: configResult.error, status: 503 };
  }

  const trimmedInput = request.input.trim();
  if (!trimmedInput) {
    return { ok: false, error: "Input prompt cannot be empty.", status: 400 };
  }

  const client = getOrCreateGeminiClient(configResult.data.apiKey);
  const models = buildModelOrder(
    request.tier ?? "flash",
    configResult.data.flashModel,
    configResult.data.longModel,
  );
  const timeoutMs = request.timeoutMs ?? 20_000;
  let lastError = "Gemini request failed.";
  let lastStatus: 429 | 502 | 503 | 504 = 502;

  const currentParts = request.image
    ? [
        { text: trimmedInput },
        {
          inlineData: {
            mimeType: request.image.mimeType,
            data: request.image.dataBase64,
          },
        },
      ]
    : [{ text: trimmedInput }];

  const contents =
    request.history && request.history.length > 0
      ? [
          ...request.history.map((turn) => ({
            role: turn.role,
            parts: [{ text: turn.text }],
          })),
          { role: "user" as const, parts: currentParts },
        ]
      : request.image
        ? [{ role: "user" as const, parts: currentParts }]
        : trimmedInput;

  for (const model of models) {
    const startedAt = Date.now();
    try {
      const response = await client.models.generateContent({
        model,
        contents,
        config: {
          ...(request.systemInstruction ? { systemInstruction: request.systemInstruction } : {}),
          ...(request.maxOutputTokens !== undefined
            ? { maxOutputTokens: request.maxOutputTokens }
            : {}),
          abortSignal: AbortSignal.timeout(timeoutMs),
        },
      });
      const text = response.text?.trim() ?? "";
      if (text) {
        return {
          ok: true,
          text,
          model,
          ...(response.responseId ? { interactionId: response.responseId } : {}),
        };
      }
      lastError = `Model ${model} returned an empty response.`;
      lastStatus = 502;
    } catch (err) {
      lastError = err instanceof Error ? err.message : "Gemini request failed.";
      lastStatus = classifyGeminiErrorStatus(lastError);
      console.warn(
        `[FarmPulse AI] ${model} failed (${lastStatus}, ${Date.now() - startedAt}ms):`,
        lastError.slice(0, 160),
      );
      if (lastStatus !== 503 && lastStatus !== 429 && lastStatus !== 504) {
        break;
      }
    }
  }

  return { ok: false, error: lastError, status: lastStatus };
}
