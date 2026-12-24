"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  clearOtpDraft,
  DEFAULT_OTP_EXPIRY_SECONDS,
  formatCountdown,
  loadOtpDraft,
  OTP_RESEND_COOLDOWN_SECONDS,
  saveOtpDraft,
  secondsRemaining,
} from "@/lib/auth/ui-state";
import { normalizeEmail, normalizePhone } from "@/lib/auth/validation";

export type AuthView = "login" | "signup" | "forgot-password" | "reset-password";

const INPUT_CLASS =
  "mt-1 block min-h-12 w-full rounded-lg border border-fp-border bg-fp-bg px-3 text-base text-fp-text placeholder:text-fp-text-muted focus:border-fp-green focus:outline-2 focus:outline-fp-green";

const PRIMARY_BTN_CLASS =
  "inline-flex min-h-12 w-full cursor-pointer items-center justify-center rounded-lg bg-fp-green px-4 text-base font-semibold text-fp-on-green transition-colors hover:bg-fp-green-hover disabled:cursor-not-allowed disabled:opacity-60";

const SECONDARY_BTN_CLASS =
  "inline-flex min-h-12 w-full cursor-pointer items-center justify-center rounded-lg border border-fp-border bg-fp-bg px-4 text-sm font-semibold text-fp-text transition-colors hover:bg-fp-surface disabled:opacity-60";

interface OtpRequestResponse {
  ok: boolean;
  phone?: string;
  expiresInSeconds?: number;
  retryAfterSeconds?: number;
  devOtp?: string;
  error?: string;
}

interface OtpVerifyResponse {
  ok: boolean;
  nextPath?: string;
  retryAfterSeconds?: number;
  error?: string;
}

function PhoneOtpForm({
  mode,
  onSelectView,
}: {
  mode: "login" | "signup";
  onSelectView: (view: AuthView) => void;
}) {
  const isSignup = mode === "signup";
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [normalizedPhone, setNormalizedPhone] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"phone" | "code">("phone");
  const [devOtp, setDevOtp] = useState<string | null>(null);
  const [expiresAtMs, setExpiresAtMs] = useState<number | null>(null);
  const [resendAvailableAtMs, setResendAvailableAtMs] = useState<number | null>(null);
  const [rateLimitUntilMs, setRateLimitUntilMs] = useState<number | null>(null);
  const [nowMs, setNowMs] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);
  const [attemptedSubmit, setAttemptedSubmit] = useState(false);
  const [busy, setBusy] = useState(false);

  const shouldFocusRef = useRef(false);
  const phoneInputRef = useRef<HTMLInputElement>(null);
  const emailInputRef = useRef<HTMLInputElement>(null);
  const otpInputRef = useRef<HTMLInputElement>(null);

  const errorId = `${mode}-otp-error`;
  const otpHintId = `${mode}-otp-hint`;
  const phoneValidationId = `${mode}-phone-validation`;
  const emailValidationId = `${mode}-email-validation`;

  const isPhoneValid = phone.trim().length > 0 && normalizePhone(phone).ok;
  const showPhoneValidation = (phone.length > 0 || attemptedSubmit) && !isPhoneValid;
  const phoneDescribedBy =
    [showPhoneValidation ? phoneValidationId : null, error ? errorId : null]
      .filter(Boolean)
      .join(" ") || undefined;

  const isEmailValid = !isSignup || (email.trim().length > 0 && normalizeEmail(email).ok);
  const showEmailValidation = isSignup && (email.length > 0 || attemptedSubmit) && !isEmailValid;
  const emailDescribedBy =
    [showEmailValidation ? emailValidationId : null, error ? errorId : null]
      .filter(Boolean)
      .join(" ") || undefined;

  useEffect(() => {
    const timerId = window.setTimeout(() => {
      const draft = loadOtpDraft(mode);
      if (!draft) return;
      setPhone(draft.phone);
      setEmail(draft.email);
      setNormalizedPhone(draft.normalizedPhone);
      setExpiresAtMs(draft.expiresAtMs);
      setResendAvailableAtMs(draft.resendAvailableAtMs);
      setNowMs(Date.now());
      setStep(draft.step);
    }, 0);
    return () => window.clearTimeout(timerId);
  }, [mode]);

  useEffect(() => {
    if (!shouldFocusRef.current) return;
    shouldFocusRef.current = false;
    if (step === "code") {
      otpInputRef.current?.focus();
    } else {
      phoneInputRef.current?.focus();
    }
  }, [step]);

  useEffect(() => {
    if (step !== "code" && rateLimitUntilMs === null) return;
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [step, rateLimitUntilMs]);

  const expiryLeft = secondsRemaining(expiresAtMs, nowMs);
  const resendLeft = secondsRemaining(resendAvailableAtMs, nowMs);
  const rateLimitLeft = secondsRemaining(rateLimitUntilMs, nowMs);
  const isRateLimited = rateLimitLeft > 0;
  const isExpired = step === "code" && expiresAtMs !== null && expiryLeft === 0;
  const isCodeValid = /^\d{6}$/.test(code);
  const canRequestCode = isPhoneValid && isEmailValid && !isRateLimited;
  const canVerifyCode = isCodeValid && !isExpired && !isRateLimited;

  async function requestCode(targetPhone: string) {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/request-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: targetPhone }),
      });
      const data = (await res.json()) as OtpRequestResponse;
      if (!res.ok || !data.ok) {
        if (res.status === 429 && data.retryAfterSeconds) {
          const now = Date.now();
          setNowMs(now);
          setRateLimitUntilMs(now + data.retryAfterSeconds * 1000);
        }
        setError(data.error ?? "Could not send code.");
        return;
      }
      const nextPhone = data.phone ?? targetPhone;
      const now = Date.now();
      const ttlSeconds = data.expiresInSeconds ?? DEFAULT_OTP_EXPIRY_SECONDS;
      const nextExpiry = now + ttlSeconds * 1000;
      const nextResend = now + OTP_RESEND_COOLDOWN_SECONDS * 1000;

      setNormalizedPhone(nextPhone);
      setDevOtp(data.devOtp ?? null);
      setExpiresAtMs(nextExpiry);
      setResendAvailableAtMs(nextResend);
      setNowMs(now);
      setCode("");
      shouldFocusRef.current = true;
      setStep("code");
      saveOtpDraft(mode, {
        step: "code",
        phone: targetPhone,
        email: isSignup ? email.trim().toLowerCase() : "",
        normalizedPhone: nextPhone,
        expiresAtMs: nextExpiry,
        resendAvailableAtMs: nextResend,
      });
    } catch {
      setError("Network error. Check your signal and try again.");
    } finally {
      setBusy(false);
    }
  }

  async function handleCodeSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isExpired) {
      setError("This code has expired. Tap Resend Code for a new one.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone: normalizedPhone,
          code,
          ...(isSignup && email.trim() ? { email: email.trim().toLowerCase() } : {}),
        }),
      });
      const data = (await res.json()) as OtpVerifyResponse;
      if (!res.ok || !data.ok) {
        if (res.status === 429 && data.retryAfterSeconds) {
          const now = Date.now();
          setNowMs(now);
          setRateLimitUntilMs(now + data.retryAfterSeconds * 1000);
        }
        setError(data.error ?? "Verification failed.");
        return;
      }
      clearOtpDraft(mode);
      window.location.assign(data.nextPath ?? "/dashboard");
    } catch {
      setError("Network error. Check your signal and try again.");
    } finally {
      setBusy(false);
    }
  }

  function handleChangePhone() {
    clearOtpDraft(mode);
    setCode("");
    setDevOtp(null);
    setExpiresAtMs(null);
    setResendAvailableAtMs(null);
    setError(null);
    setAttemptedSubmit(false);
    shouldFocusRef.current = true;
    setStep("phone");
  }

  function handlePhoneSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedPhone = phone.trim();
    const trimmedEmail = email.trim().toLowerCase();
    setPhone(trimmedPhone);
    if (isSignup) {
      setEmail(trimmedEmail);
    }
    if (!isPhoneValid) {
      setAttemptedSubmit(true);
      phoneInputRef.current?.focus();
      return;
    }
    if (!isEmailValid) {
      setAttemptedSubmit(true);
      emailInputRef.current?.focus();
      return;
    }
    void requestCode(trimmedPhone);
  }

  return (
    <div className="space-y-4">
      <div
        id={errorId}
        role="alert"
        aria-live="assertive"
        aria-atomic="true"
        className={
          error
            ? "rounded-lg border border-fp-border bg-fp-surface p-3 text-sm font-medium text-fp-text"
            : "sr-only"
        }
      >
        {error ?? ""}
      </div>

      {step === "phone" ? (
        <form
          onSubmit={handlePhoneSubmit}
          noValidate
          aria-label={mode === "login" ? "Login phone request" : "Signup phone request"}
          aria-busy={busy}
          className="space-y-4"
        >
          {isSignup ? (
            <div>
              <label htmlFor={`${mode}-email`} className="block text-sm font-medium text-fp-text">
                Email address
              </label>
              <input
                ref={emailInputRef}
                id={`${mode}-email`}
                name="email"
                type="email"
                inputMode="email"
                autoComplete="email"
                required
                aria-invalid={showEmailValidation || Boolean(error)}
                aria-describedby={emailDescribedBy}
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                onBlur={() => setEmail((prev) => prev.trim())}
                placeholder="musa@example.com"
                className={INPUT_CLASS}
              />
              <p
                id={emailValidationId}
                aria-live="polite"
                className={
                  showEmailValidation ? "mt-1.5 text-sm font-medium text-red-700" : "sr-only"
                }
              >
                {showEmailValidation ? "Enter a valid email address" : ""}
              </p>
            </div>
          ) : null}

          <div>
            <label htmlFor={`${mode}-phone`} className="block text-sm font-medium text-fp-text">
              Mobile phone number
            </label>
            <input
              ref={phoneInputRef}
              id={`${mode}-phone`}
              name="phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              required
              aria-invalid={showPhoneValidation || Boolean(error)}
              aria-describedby={phoneDescribedBy}
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              onBlur={() => setPhone((prev) => prev.trim())}
              placeholder="0801 234 5678"
              className={INPUT_CLASS}
            />
            <p
              id={phoneValidationId}
              aria-live="polite"
              className={
                showPhoneValidation ? "mt-1.5 text-sm font-medium text-red-700" : "sr-only"
              }
            >
              {showPhoneValidation ? "Enter a valid mobile phone number" : ""}
            </p>
          </div>
          <button type="submit" disabled={busy || !canRequestCode} className={PRIMARY_BTN_CLASS}>
            {isRateLimited
              ? `Try again in ${formatCountdown(rateLimitLeft)}`
              : busy
                ? "Sending code..."
                : "Send 6-Digit SMS Code"}
          </button>
        </form>
      ) : (
        <form
          onSubmit={handleCodeSubmit}
          aria-label="SMS verification"
          aria-busy={busy}
          className="space-y-4"
        >
          <p id={otpHintId} className="text-sm text-fp-text-muted">
            Enter the 6-digit SMS code sent to{" "}
            <strong className="text-fp-text">{normalizedPhone}</strong>.{" "}
            {expiresAtMs !== null ? (
              <span
                className="font-medium text-fp-text tabular-nums"
                data-testid="otp-expiry-timer"
              >
                {isExpired
                  ? "Code expired. Request a new code."
                  : `Expires in ${formatCountdown(expiryLeft)}.`}
              </span>
            ) : null}
          </p>

          {devOtp ? (
            <div
              data-testid="dev-otp-banner"
              className="rounded-lg border border-fp-green bg-fp-green-soft p-3 text-sm text-fp-text"
            >
              Dev SMS preview code:{" "}
              <strong data-testid="dev-otp-code" className="font-mono text-fp-green">
                {devOtp}
              </strong>
            </div>
          ) : null}

          <div>
            <label htmlFor={`${mode}-otp`} className="block text-sm font-medium text-fp-text">
              6-digit SMS code
            </label>
            <input
              ref={otpInputRef}
              id={`${mode}-otp`}
              name="code"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              minLength={6}
              maxLength={6}
              pattern="[0-9]{6}"
              title="Enter the 6-digit numeric code"
              required
              aria-invalid={Boolean(error)}
              aria-describedby={error ? `${otpHintId} ${errorId}` : otpHintId}
              value={code}
              onChange={(event) => setCode(event.target.value.replace(/\D/g, ""))}
              placeholder="123456"
              className={INPUT_CLASS}
            />
          </div>

          <button type="submit" disabled={busy || !canVerifyCode} className={PRIMARY_BTN_CLASS}>
            {isRateLimited
              ? `Try again in ${formatCountdown(rateLimitLeft)}`
              : busy
                ? "Verifying..."
                : "Verify & Continue"}
          </button>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={busy || resendLeft > 0}
              onClick={() => void requestCode(normalizedPhone)}
              className={SECONDARY_BTN_CLASS}
            >
              {resendLeft > 0 ? `Resend in ${resendLeft}s` : "Resend Code"}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={handleChangePhone}
              className={SECONDARY_BTN_CLASS}
            >
              Change Phone
            </button>
          </div>
        </form>
      )}

      <div className="space-y-2 pt-2 text-center text-sm text-fp-text-muted">
        {mode === "login" ? (
          <>
            <p>
              New to FarmPulse?{" "}
              <button
                type="button"
                onClick={() => onSelectView("signup")}
                className="cursor-pointer font-semibold text-fp-green hover:underline"
              >
                Sign Up
              </button>
            </p>
            <p>
              <button
                type="button"
                onClick={() => onSelectView("forgot-password")}
                className="cursor-pointer font-medium text-fp-green hover:underline"
              >
                Trouble signing in?
              </button>
            </p>
          </>
        ) : (
          <p>
            Already have an account?{" "}
            <button
              type="button"
              onClick={() => onSelectView("login")}
              className="cursor-pointer font-semibold text-fp-green hover:underline"
            >
              Login
            </button>
          </p>
        )}
      </div>
    </div>
  );
}

export function LoginForm({ onSelectView }: { onSelectView: (view: AuthView) => void }) {
  return <PhoneOtpForm mode="login" onSelectView={onSelectView} />;
}

export function SignupForm({ onSelectView }: { onSelectView: (view: AuthView) => void }) {
  return <PhoneOtpForm mode="signup" onSelectView={onSelectView} />;
}
