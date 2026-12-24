"use client";

import { useEffect, useState, type FormEvent } from "react";
import type { AuthView } from "@/components/auth-forms";
import { formatCountdown, secondsRemaining } from "@/lib/auth/ui-state";

const INPUT_CLASS =
  "mt-1 block min-h-12 w-full rounded-lg border border-fp-border bg-fp-bg px-3 text-base text-fp-text placeholder:text-fp-text-muted focus:border-fp-green focus:outline-2 focus:outline-fp-green";

const PRIMARY_BTN_CLASS =
  "inline-flex min-h-12 w-full cursor-pointer items-center justify-center rounded-lg bg-fp-green px-4 text-base font-semibold text-fp-on-green transition-colors hover:bg-fp-green-hover disabled:cursor-not-allowed disabled:opacity-60";

const SECONDARY_BTN_CLASS =
  "inline-flex min-h-12 w-full cursor-pointer items-center justify-center rounded-lg border border-fp-border bg-fp-bg px-4 text-sm font-semibold text-fp-text transition-colors hover:bg-fp-surface";

const MAX_RECOVERY_ATTEMPTS = 5;
const RECOVERY_WINDOW_SECONDS = 15 * 60;

interface RecoveryFormProps {
  onSelectView: (view: AuthView) => void;
}

function useCooldownGuard() {
  const [attempts, setAttempts] = useState(0);
  const [lockedUntilMs, setLockedUntilMs] = useState<number | null>(null);
  const [nowMs, setNowMs] = useState(0);

  useEffect(() => {
    if (lockedUntilMs === null) return;
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [lockedUntilMs]);

  const cooldownLeft = secondsRemaining(lockedUntilMs, nowMs);
  const isLocked = cooldownLeft > 0;

  function recordAttempt(): boolean {
    const next = attempts + 1;
    setAttempts(next);
    if (next >= MAX_RECOVERY_ATTEMPTS) {
      const now = Date.now();
      setNowMs(now);
      setLockedUntilMs(now + RECOVERY_WINDOW_SECONDS * 1000);
      return false;
    }
    return true;
  }

  return { isLocked, cooldownLeft, recordAttempt };
}

export function ForgotPasswordForm({ onSelectView }: RecoveryFormProps) {
  const [identifier, setIdentifier] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const { isLocked, cooldownLeft, recordAttempt } = useCooldownGuard();
  const isIdentifierValid = identifier.trim().length >= 5;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isLocked) return;

    const rawTrimmed = identifier.trim();
    const normalizedIdentifier = rawTrimmed.includes("@") ? rawTrimmed.toLowerCase() : rawTrimmed;
    setIdentifier(normalizedIdentifier);
    if (normalizedIdentifier.length < 5) {
      setSubmitted(false);
      setError("Enter a valid phone number or email address.");
      return;
    }

    if (!recordAttempt()) {
      setSubmitted(false);
      setError("Too many reset requests. Please wait 15 minutes before trying again.");
      return;
    }

    setError(null);
    setSubmitted(true);
  }

  return (
    <form onSubmit={handleSubmit} aria-label="Request password reset" className="space-y-4">
      <div
        id="forgot-error"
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

      <div>
        <label htmlFor="forgot-identifier" className="block text-sm font-medium text-fp-text">
          Phone number or email
        </label>
        <input
          id="forgot-identifier"
          name="identifier"
          type="text"
          autoComplete="username"
          required
          aria-invalid={Boolean(error)}
          aria-describedby={error ? "forgot-error" : undefined}
          value={identifier}
          onChange={(event) => setIdentifier(event.target.value)}
          onBlur={() => setIdentifier((prev) => prev.trim())}
          placeholder="0801 234 5678 or you@example.com"
          className={INPUT_CLASS}
        />
      </div>

      <button type="submit" disabled={!isIdentifierValid || isLocked} className={PRIMARY_BTN_CLASS}>
        {isLocked ? `Try again in ${formatCountdown(cooldownLeft)}` : "Send Reset Link"}
      </button>

      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className={
          submitted
            ? "rounded-lg border border-fp-border bg-fp-surface p-3 text-sm text-fp-text"
            : "sr-only"
        }
      >
        {submitted
          ? `Reset instructions prepared for ${identifier.trim()}. Use the link below to preview the reset screen.`
          : ""}
      </div>

      <button
        type="button"
        onClick={() => onSelectView("reset-password")}
        className={SECONDARY_BTN_CLASS}
      >
        Go to Reset Password
      </button>

      <p className="pt-2 text-center text-sm text-fp-text-muted">
        Remembered your password?{" "}
        <button
          type="button"
          onClick={() => onSelectView("login")}
          className="cursor-pointer font-semibold text-fp-green hover:underline"
        >
          Back to Login
        </button>
      </p>
    </form>
  );
}

export function ResetPasswordForm({ onSelectView }: RecoveryFormProps) {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [updated, setUpdated] = useState(false);
  const { isLocked, cooldownLeft, recordAttempt } = useCooldownGuard();
  const trimmedPassword = password.trim();
  const trimmedConfirm = confirmPassword.trim();
  const isPasswordValid = trimmedPassword.length >= 8 && trimmedPassword === trimmedConfirm;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isLocked) return;

    setPassword(trimmedPassword);
    setConfirmPassword(trimmedConfirm);
    if (trimmedPassword.length < 8) {
      setUpdated(false);
      setError("Password must be at least 8 characters long.");
      return;
    }
    if (trimmedPassword !== trimmedConfirm) {
      setUpdated(false);
      setError("Passwords do not match. Re-enter both fields.");
      return;
    }

    if (!recordAttempt()) {
      setUpdated(false);
      setError("Too many attempts. Please wait 15 minutes before trying again.");
      return;
    }

    setError(null);
    setUpdated(true);
  }

  return (
    <form onSubmit={handleSubmit} aria-label="Set a new password" className="space-y-4">
      <div
        id="reset-error"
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

      <div>
        <label htmlFor="reset-password" className="block text-sm font-medium text-fp-text">
          New password
        </label>
        <input
          id="reset-password"
          name="password"
          type="password"
          autoComplete="new-password"
          required
          aria-invalid={Boolean(error)}
          aria-describedby={error ? "reset-error" : undefined}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          onBlur={() => setPassword((prev) => prev.trim())}
          placeholder="At least 8 characters"
          className={INPUT_CLASS}
        />
      </div>

      <div>
        <label htmlFor="reset-confirm" className="block text-sm font-medium text-fp-text">
          Confirm new password
        </label>
        <input
          id="reset-confirm"
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          required
          aria-invalid={Boolean(error)}
          aria-describedby={error ? "reset-error" : undefined}
          value={confirmPassword}
          onChange={(event) => setConfirmPassword(event.target.value)}
          onBlur={() => setConfirmPassword((prev) => prev.trim())}
          placeholder="Re-enter your new password"
          className={INPUT_CLASS}
        />
      </div>

      <button type="submit" disabled={!isPasswordValid || isLocked} className={PRIMARY_BTN_CLASS}>
        {isLocked ? `Try again in ${formatCountdown(cooldownLeft)}` : "Update Password"}
      </button>

      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className={
          updated
            ? "rounded-lg border border-fp-green bg-fp-green-soft p-3 text-sm text-fp-text"
            : "sr-only"
        }
      >
        {updated
          ? "Preview complete. FarmPulse uses passwordless 6-digit SMS codes—return to Login below."
          : ""}
      </div>

      <div className="flex flex-col gap-2 pt-2 text-center text-sm text-fp-text-muted">
        <button
          type="button"
          onClick={() => onSelectView("login")}
          className="inline-flex min-h-12 cursor-pointer items-center justify-center font-semibold text-fp-green hover:underline"
        >
          Back to Login
        </button>
        <button
          type="button"
          onClick={() => onSelectView("forgot-password")}
          className="inline-flex min-h-12 cursor-pointer items-center justify-center font-medium text-fp-text-muted hover:text-fp-green"
        >
          Need a new reset link?
        </button>
      </div>
    </form>
  );
}
