"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";

export type AuthView = "login" | "signup" | "forgot-password" | "reset-password";

const INPUT_CLASS =
  "mt-1 block min-h-12 w-full rounded-lg border border-fp-border bg-fp-bg px-3 text-base text-fp-text placeholder:text-fp-text-muted focus:border-fp-green focus:outline-2 focus:outline-fp-green";

const PRIMARY_BTN_CLASS =
  "inline-flex min-h-12 w-full items-center justify-center rounded-lg bg-fp-green px-4 text-base font-semibold text-fp-on-green transition-colors hover:bg-fp-green-hover disabled:opacity-60";

const SECONDARY_BTN_CLASS =
  "inline-flex min-h-12 w-full items-center justify-center rounded-lg border border-fp-border bg-fp-bg px-4 text-sm font-semibold text-fp-text transition-colors hover:bg-fp-surface disabled:opacity-60";

interface OtpRequestResponse {
  ok: boolean;
  phone?: string;
  devOtp?: string;
  error?: string;
}

interface OtpVerifyResponse {
  ok: boolean;
  nextPath?: string;
  error?: string;
}

function PhoneOtpForm({
  mode,
  onSelectView,
}: {
  mode: "login" | "signup";
  onSelectView: (view: AuthView) => void;
}) {
  const [phone, setPhone] = useState("");
  const [normalizedPhone, setNormalizedPhone] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"phone" | "code">("phone");
  const [devOtp, setDevOtp] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const hasMountedRef = useRef(false);
  const phoneInputRef = useRef<HTMLInputElement>(null);
  const otpInputRef = useRef<HTMLInputElement>(null);

  const errorId = `${mode}-otp-error`;
  const otpHintId = `${mode}-otp-hint`;

  useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      return;
    }
    if (step === "code") {
      otpInputRef.current?.focus();
    } else {
      phoneInputRef.current?.focus();
    }
  }, [step]);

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
        setError(data.error ?? "Could not send code.");
        return;
      }
      setNormalizedPhone(data.phone ?? targetPhone);
      setDevOtp(data.devOtp ?? null);
      setStep("code");
    } catch {
      setError("Network error. Check your signal and try again.");
    } finally {
      setBusy(false);
    }
  }

  async function handlePhoneSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await requestCode(phone);
  }

  async function handleCodeSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: normalizedPhone, code }),
      });
      const data = (await res.json()) as OtpVerifyResponse;
      if (!res.ok || !data.ok) {
        setError(data.error ?? "Verification failed.");
        return;
      }
      window.location.assign(data.nextPath ?? "/dashboard");
    } catch {
      setError("Network error. Check your signal and try again.");
    } finally {
      setBusy(false);
    }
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
          aria-label={mode === "login" ? "Login phone request" : "Signup phone request"}
          aria-busy={busy}
          className="space-y-4"
        >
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
              aria-invalid={Boolean(error)}
              aria-describedby={error ? errorId : undefined}
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              placeholder="0801 234 5678"
              className={INPUT_CLASS}
            />
          </div>
          <button type="submit" disabled={busy} className={PRIMARY_BTN_CLASS}>
            {busy ? "Sending code..." : "Send 6-Digit SMS Code"}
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
            <strong className="text-fp-text">{normalizedPhone}</strong>.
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

          <button type="submit" disabled={busy} className={PRIMARY_BTN_CLASS}>
            {busy ? "Verifying..." : "Verify & Continue"}
          </button>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => requestCode(normalizedPhone)}
              className={SECONDARY_BTN_CLASS}
            >
              Resend Code
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                setStep("phone");
                setCode("");
                setDevOtp(null);
                setError(null);
              }}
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
