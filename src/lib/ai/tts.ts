import { z } from "zod";
import { getOrCreateGeminiClient } from "@/lib/ai/client";
import { getGeminiConfig } from "@/lib/ai/config";

export const MAX_TTS_TEXT_LENGTH = 1_200;

const ttsRequestSchema = z.object({
  messageId: z.string().trim().min(1, "Message ID is required.").max(120),
  text: z
    .string()
    .trim()
    .min(1, "Reply text is required.")
    .max(MAX_TTS_TEXT_LENGTH, `Text must be ${MAX_TTS_TEXT_LENGTH} characters or fewer.`),
});

export type TtsRequestInput = z.infer<typeof ttsRequestSchema>;

export function parseTtsInput(
  body: unknown,
): { ok: true; data: TtsRequestInput } | { ok: false; error: string } {
  const parsed = ttsRequestSchema.safeParse(body);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid TTS request." };
  }
  return { ok: true, data: parsed.data };
}

export function wrapPcm16AsWav(pcmBytes: Buffer, sampleRate = 24_000): Buffer {
  const header = Buffer.alloc(44);
  const dataSize = pcmBytes.byteLength;
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + dataSize, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(sampleRate * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write("data", 36);
  header.writeUInt32LE(dataSize, 40);
  return Buffer.concat([header, pcmBytes]);
}

export type TtsSynthesisResult =
  | { ok: true; mimeType: string; audioBase64: string; model: string }
  | { ok: false; fallback: "browser_tts"; error: string };

export async function synthesizeReplySpeech(text: string): Promise<TtsSynthesisResult> {
  const ttsModel = process.env.GEMINI_MODEL_TTS?.trim();
  if (!ttsModel) {
    return {
      ok: false,
      fallback: "browser_tts",
      error: "Server TTS model is not configured; using device speech.",
    };
  }

  const configResult = getGeminiConfig();
  if (!configResult.ok) {
    return { ok: false, fallback: "browser_tts", error: configResult.error };
  }

  try {
    const client = getOrCreateGeminiClient(configResult.data.apiKey);
    const response = await client.models.generateContent({
      model: ttsModel,
      contents: `Read this farm advice clearly in calm, plain English:\n${text}`,
      config: {
        responseModalities: ["AUDIO"],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: "Kore" },
          },
        },
        abortSignal: AbortSignal.timeout(10_000),
      },
    });

    const parts = response.candidates?.[0]?.content?.parts ?? [];
    const audioPart = parts.find((part) => part.inlineData?.data);
    const rawData = audioPart?.inlineData?.data;
    const rawMime = audioPart?.inlineData?.mimeType ?? "audio/pcm";
    if (!rawData) {
      return { ok: false, fallback: "browser_tts", error: "No audio returned by TTS model." };
    }

    if (rawMime.toLowerCase().includes("pcm") || rawMime.toLowerCase().includes("l16")) {
      const wavBuffer = wrapPcm16AsWav(Buffer.from(rawData, "base64"));
      return {
        ok: true,
        mimeType: "audio/wav",
        audioBase64: wavBuffer.toString("base64"),
        model: ttsModel,
      };
    }

    return { ok: true, mimeType: rawMime, audioBase64: rawData, model: ttsModel };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "TTS failed.";
    console.warn("[FarmPulse TTS] Falling back to browser speech:", msg.slice(0, 140));
    return { ok: false, fallback: "browser_tts", error: "Using device speech playback." };
  }
}
