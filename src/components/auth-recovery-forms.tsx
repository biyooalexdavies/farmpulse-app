"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

const INPUT_CLASS =
  "mt-1 block min-h-12 w-full rounded-lg border border-fp-border bg-fp-bg px-3 text-base text-fp-text placeholder:text-fp-text-muted focus:border-fp-green focus:outline-2 focus:outline-fp-green";

const PRIMARY_BTN_CLASS =
  "inline-flex min-h-12 w-full items-center justify-center rounded-lg bg-fp-green px-4 text-base font-semibold text-fp-on-green transition-colors hover:bg-fp-green-hover";

const SECONDARY_LINK_CLASS =
  "inline-flex min-h-12 w-full items-center justify-center rounded-lg border border-fp-border bg-fp-bg px-4 text-sm font-semibold text-fp-text transition-colors hover:bg-fp-surface";

export function ForgotPasswordForm() {
  const [submitted, setSubmitted] = useState(false);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitted(true);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label htmlFor="forgot-identifier" className="block text-sm font-medium text-fp-text">
          Phone number or email
        </label>
        <input
          id="forgot-identifier"
          name="identifier"
          type="text"
          autoComplete="username"
          placeholder="0801 234 5678 or you@example.com"
          className={INPUT_CLASS}
        />
      </div>

      <button type="submit" className={PRIMARY_BTN_CLASS}>
        Send Reset Link
      </button>

      {submitted ? (
        <div
          role="status"
          className="rounded-lg border border-fp-border bg-fp-surface p-3 text-sm text-fp-text"
        >
          Reset instructions prepared. Use the link below to preview the reset screen.
        </div>
      ) : null}

      <Link href="/reset-password" className={SECONDARY_LINK_CLASS}>
        Go to Reset Password
      </Link>

      <p className="pt-2 text-center text-sm text-fp-text-muted">
        Remembered your password?{" "}
        <Link href="/login" className="font-semibold text-fp-green hover:underline">
          Back to Login
        </Link>
      </p>
    </form>
  );
}

export function ResetPasswordForm() {
  const router = useRouter();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    router.push("/login");
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label htmlFor="reset-password" className="block text-sm font-medium text-fp-text">
          New password
        </label>
        <input
          id="reset-password"
          name="password"
          type="password"
          autoComplete="new-password"
          placeholder="Enter a new password"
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
          placeholder="Re-enter your new password"
          className={INPUT_CLASS}
        />
      </div>

      <button type="submit" className={PRIMARY_BTN_CLASS}>
        Update Password
      </button>

      <div className="flex flex-col gap-2 pt-2 text-center text-sm text-fp-text-muted">
        <Link
          href="/login"
          className="inline-flex min-h-12 items-center justify-center font-semibold text-fp-green hover:underline"
        >
          Back to Login
        </Link>
        <Link
          href="/forgot-password"
          className="inline-flex min-h-12 items-center justify-center font-medium text-fp-text-muted hover:text-fp-green"
        >
          Need a new reset link?
        </Link>
      </div>
    </form>
  );
}
