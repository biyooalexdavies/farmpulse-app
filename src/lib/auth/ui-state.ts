export const DEFAULT_OTP_EXPIRY_SECONDS = 120;
export const OTP_RESEND_COOLDOWN_SECONDS = 30;

export interface OtpDraftState {
  step: "phone" | "code";
  phone: string;
  email: string;
  normalizedPhone: string;
  expiresAtMs: number | null;
  resendAvailableAtMs: number | null;
}

const DRAFT_KEY_PREFIX = "fp_auth_draft_";

function getStorageKey(mode: "login" | "signup"): string {
  return `${DRAFT_KEY_PREFIX}${mode}`;
}

export function loadOtpDraft(mode: "login" | "signup"): OtpDraftState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(getStorageKey(mode));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<OtpDraftState>;
    const step = parsed.step === "code" ? "code" : "phone";
    const phone = typeof parsed.phone === "string" ? parsed.phone : "";
    const email = typeof parsed.email === "string" ? parsed.email : "";
    const normalizedPhone =
      typeof parsed.normalizedPhone === "string" ? parsed.normalizedPhone : "";
    const expiresAtMs = typeof parsed.expiresAtMs === "number" ? parsed.expiresAtMs : null;
    const resendAvailableAtMs =
      typeof parsed.resendAvailableAtMs === "number" ? parsed.resendAvailableAtMs : null;

    if (step === "code" && !normalizedPhone) return null;
    return { step, phone, email, normalizedPhone, expiresAtMs, resendAvailableAtMs };
  } catch {
    return null;
  }
}

export function saveOtpDraft(mode: "login" | "signup", draft: OtpDraftState): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(getStorageKey(mode), JSON.stringify(draft));
  } catch {
    // Ignore storage quota or privacy-mode errors.
  }
}

export function clearOtpDraft(mode: "login" | "signup"): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(getStorageKey(mode));
  } catch {
    // Ignore storage errors.
  }
}

export function secondsRemaining(targetMs: number | null, nowMs: number): number {
  if (targetMs === null) return 0;
  return Math.max(0, Math.ceil((targetMs - nowMs) / 1000));
}

export function formatCountdown(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds);
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}
