export const MAX_VOICE_SECONDS = 60;
export const MAX_VOICE_BYTES = 1024 * 1024;
export const MIN_VOICE_BYTES = 64;
export const VOICE_BITRATE_BPS = 24_000;

export const MAX_OFFLINE_VOICE_CLIPS = 10;
export const MAX_OFFLINE_VOICE_SECONDS = 30;
export const MAX_OFFLINE_VOICE_BYTES = 100 * 1024;
export const OFFLINE_VOICE_BITRATE_BPS = 16_000;

export const ALLOWED_AUDIO_MIMES = [
  "audio/webm",
  "audio/ogg",
  "audio/mp4",
  "audio/mpeg",
  "audio/wav",
] as const;

export type AllowedAudioMimeType = (typeof ALLOWED_AUDIO_MIMES)[number];

const PREFERRED_RECORDER_TYPES = [
  "audio/webm;codecs=opus",
  "audio/ogg;codecs=opus",
  "audio/webm",
  "audio/mp4",
] as const;

export function pickSupportedAudioMimeType(): string | undefined {
  if (typeof MediaRecorder === "undefined" || typeof MediaRecorder.isTypeSupported !== "function") {
    return undefined;
  }
  for (const candidate of PREFERRED_RECORDER_TYPES) {
    if (MediaRecorder.isTypeSupported(candidate)) {
      return candidate;
    }
  }
  return undefined;
}

export function normalizeAudioMimeType(rawType: string): AllowedAudioMimeType | null {
  const base = rawType.split(";")[0]?.trim().toLowerCase() ?? "";
  if (base === "audio/x-wav") return "audio/wav";
  if (base === "audio/mp3") return "audio/mpeg";
  if (base === "audio/x-m4a" || base === "audio/aac") return "audio/mp4";
  if (ALLOWED_AUDIO_MIMES.includes(base as AllowedAudioMimeType)) {
    return base as AllowedAudioMimeType;
  }
  return null;
}

export function formatVoiceTimer(seconds: number): string {
  const safe = Math.max(0, Math.min(MAX_VOICE_SECONDS, Math.floor(seconds)));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

export function audioBlobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      const commaIndex = result.indexOf(",");
      resolve(commaIndex === -1 ? result : result.slice(commaIndex + 1));
    };
    reader.onerror = () => reject(new Error("Could not read voice recording."));
    reader.readAsDataURL(blob);
  });
}
