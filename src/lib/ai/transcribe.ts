import { z } from "zod";
import { getOrCreateGeminiClient } from "@/lib/ai/client";
import { FALLBACK_GEMINI_MODEL, getGeminiConfig } from "@/lib/ai/config";

export const ALLOWED_AUDIO_MIMES = [
  "audio/webm",
  "audio/ogg",
  "audio/mp4",
  "audio/mpeg",
  "audio/wav",
] as const;

export const MAX_AUDIO_BYTES = 1024 * 1024;
export const MIN_AUDIO_BYTES = 64;
export const MAX_AUDIO_DURATION_SECONDS = 60.5;
const MAX_AUDIO_BASE64_LENGTH = Math.ceil((MAX_AUDIO_BYTES * 4) / 3) + 16;

const TRANSCRIBE_INSTRUCTION = [
  "Transcribe the spoken words accurately into plain text.",
  "Return ONLY the spoken transcript with no extra commentary or formatting.",
  "If the recording is silent, empty, or contains no clear speech, return exactly: [NO_SPEECH]",
].join("\n");

const transcribeSchema = z.object({
  mimeType: z.enum(ALLOWED_AUDIO_MIMES, {
    error: "Unsupported audio format. Record with your microphone and try again.",
  }),
  dataBase64: z
    .string({ error: "Voice recording is empty." })
    .trim()
    .min(16, { error: "Voice recording is empty. Please try speaking again." })
    .max(MAX_AUDIO_BASE64_LENGTH, { error: "Voice recording exceeds the 1 MB limit." }),
  durationSeconds: z
    .number({ error: "Recording duration is required." })
    .finite()
    .min(0.1, { error: "Voice recording is empty. Hold or record longer and try again." })
    .max(MAX_AUDIO_DURATION_SECONDS, { error: "Voice recordings must be 60 seconds or shorter." }),
});

export type TranscribeAudioInput = z.infer<typeof transcribeSchema>;

function matchesAudioMagicBytes(
  buffer: Buffer,
  mimeType: (typeof ALLOWED_AUDIO_MIMES)[number],
): boolean {
  if (mimeType === "audio/webm") {
    return (
      buffer.length >= 4 &&
      buffer[0] === 0x1a &&
      buffer[1] === 0x45 &&
      buffer[2] === 0xdf &&
      buffer[3] === 0xa3
    );
  }
  if (mimeType === "audio/ogg") {
    return buffer.length >= 4 && buffer.subarray(0, 4).toString("ascii") === "OggS";
  }
  if (mimeType === "audio/mp4") {
    return buffer.length >= 12 && buffer.subarray(4, 8).toString("ascii") === "ftyp";
  }
  if (mimeType === "audio/wav") {
    return (
      buffer.length >= 12 &&
      buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
      buffer.subarray(8, 12).toString("ascii") === "WAVE"
    );
  }
  // MP3: ID3 tag or MPEG audio frame sync.
  return (
    buffer.length >= 3 &&
    (buffer.subarray(0, 3).toString("ascii") === "ID3" ||
      (buffer[0] === 0xff && ((buffer[1] ?? 0) & 0xe0) === 0xe0))
  );
}

export function parseTranscribeInput(
  body: unknown,
): { ok: true; data: TranscribeAudioInput } | { ok: false; error: string } {
  const parsed = transcribeSchema.safeParse(body);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid voice recording payload.",
    };
  }

  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(parsed.data.dataBase64)) {
    return { ok: false, error: "Voice recording data is invalid." };
  }

  const buffer = Buffer.from(parsed.data.dataBase64, "base64");
  if (buffer.byteLength < MIN_AUDIO_BYTES) {
    return { ok: false, error: "Voice recording is empty. Please speak and try again." };
  }
  if (buffer.byteLength > MAX_AUDIO_BYTES) {
    return { ok: false, error: "Voice recording exceeds the 1 MB limit." };
  }
  if (!matchesAudioMagicBytes(buffer, parsed.data.mimeType)) {
    return { ok: false, error: "Uploaded file is not a valid voice recording." };
  }

  return { ok: true, data: parsed.data };
}

export type TranscribeAudioResult =
  { ok: true; transcript: string; model: string } | { ok: false; status: number; error: string };

export async function transcribeAudioWithGemini(
  input: Pick<TranscribeAudioInput, "mimeType" | "dataBase64">,
): Promise<TranscribeAudioResult> {
  const configResult = getGeminiConfig();
  if (!configResult.ok) {
    return { ok: false, status: 503, error: "Voice transcription is not configured right now." };
  }

  const client = getOrCreateGeminiClient(configResult.data.apiKey);
  const models = [
    ...new Set([configResult.data.flashModel, FALLBACK_GEMINI_MODEL, configResult.data.longModel]),
  ];

  let lastError = "Could not transcribe voice recording right now.";
  let lastStatus = 502;

  for (const model of models) {
    const startedAt = Date.now();
    try {
      const response = await client.models.generateContent({
        model,
        contents: [
          {
            role: "user",
            parts: [
              { text: "Transcribe this farmer voice note." },
              {
                inlineData: {
                  mimeType: input.mimeType,
                  data: input.dataBase64,
                },
              },
            ],
          },
        ],
        config: {
          systemInstruction: TRANSCRIBE_INSTRUCTION,
          temperature: 0,
          maxOutputTokens: 512,
          abortSignal: AbortSignal.timeout(20_000),
        },
      });

      const transcript = response.text?.trim() ?? "";
      if (!transcript || transcript === "[NO_SPEECH]") {
        return {
          ok: false,
          status: 400,
          error: "Recording was empty or unclear. Please speak clearly and try again.",
        };
      }

      return { ok: true, transcript, model };
    } catch (err) {
      lastError = err instanceof Error ? err.message : "Transcription failed.";
      lastStatus = /\b429\b|quota|rate limit/i.test(lastError)
        ? 429
        : /\b503\b|high demand|unavailable|overloaded/i.test(lastError)
          ? 503
          : /timeout|timed out|abort/i.test(lastError)
            ? 504
            : 502;
      console.warn(
        `[FarmPulse Voice] ${model} failed (${lastStatus}, ${Date.now() - startedAt}ms):`,
        lastError.slice(0, 140),
      );
      if (lastStatus !== 503 && lastStatus !== 429 && lastStatus !== 504) {
        break;
      }
    }
  }

  return {
    ok: false,
    status: lastStatus,
    error:
      lastStatus === 503
        ? "Voice transcription is busy right now. Please try again in a moment."
        : lastStatus === 504
          ? "Voice transcription took too long. Please try again."
          : "Could not transcribe voice recording right now. Please try again.",
  };
}
