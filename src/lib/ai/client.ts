import { GoogleGenAI } from "@google/genai";
import { getGeminiConfig, type GeminiModelTier } from "@/lib/ai/config";

export interface GeminiTextRequest {
  input: string;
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

function getOrCreateClient(apiKey: string): GoogleGenAI {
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

export async function generateGeminiText(request: GeminiTextRequest): Promise<GeminiTextResult> {
  const configResult = getGeminiConfig();
  if (!configResult.ok) {
    return { ok: false, error: configResult.error, status: 503 };
  }

  const trimmedInput = request.input.trim();
  if (!trimmedInput) {
    return { ok: false, error: "Input prompt cannot be empty.", status: 400 };
  }

  const tier = request.tier ?? "flash";
  const model = tier === "long" ? configResult.data.longModel : configResult.data.flashModel;

  try {
    const client = getOrCreateClient(configResult.data.apiKey);
    const generationConfig =
      request.maxOutputTokens !== undefined || request.thinkingLevel !== undefined
        ? {
            ...(request.maxOutputTokens !== undefined
              ? { max_output_tokens: request.maxOutputTokens }
              : {}),
            ...(request.thinkingLevel !== undefined
              ? { thinking_level: request.thinkingLevel }
              : {}),
          }
        : undefined;

    const interaction = await client.interactions.create(
      {
        model,
        input: trimmedInput,
        store: request.store ?? false,
        ...(request.systemInstruction ? { system_instruction: request.systemInstruction } : {}),
        ...(generationConfig ? { generation_config: generationConfig } : {}),
      },
      {
        timeout_ms: request.timeoutMs ?? 12_000,
        retries: { strategy: "none" },
      },
    );

    return {
      ok: true,
      text: interaction.output_text ?? "",
      model,
      ...(interaction.id ? { interactionId: interaction.id } : {}),
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Gemini request failed.";
    return { ok: false, error: message, status: classifyGeminiErrorStatus(message) };
  }
}
