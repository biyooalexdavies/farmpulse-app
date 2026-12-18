"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent } from "react";

const INPUT_CLASS =
  "mt-1 block min-h-12 w-full rounded-lg border border-fp-border bg-fp-bg px-3 text-base text-fp-text placeholder:text-fp-text-muted focus:border-fp-green focus:outline-2 focus:outline-fp-green";

const PRIMARY_BTN_CLASS =
  "inline-flex min-h-12 w-full items-center justify-center rounded-lg bg-fp-green px-4 text-base font-semibold text-fp-on-green transition-colors hover:bg-fp-green-hover";

const SECONDARY_LINK_CLASS =
  "inline-flex min-h-12 w-full items-center justify-center rounded-lg border border-fp-border bg-fp-bg px-4 text-sm font-semibold text-fp-text transition-colors hover:bg-fp-surface";

export function LoginForm() {
  const router = useRouter();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    router.push("/dashboard");
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label htmlFor="login-identifier" className="block text-sm font-medium text-fp-text">
          Phone number or email
        </label>
        <input
          id="login-identifier"
          name="identifier"
          type="text"
          autoComplete="username"
          placeholder="0801 234 5678 or you@example.com"
          className={INPUT_CLASS}
        />
      </div>

      <div>
        <div className="flex items-center justify-between gap-2">
          <label htmlFor="login-password" className="block text-sm font-medium text-fp-text">
            Password
          </label>
          <Link
            href="/forgot-password"
            className="inline-flex min-h-12 items-center text-sm font-medium text-fp-green hover:underline"
          >
            Forgot password?
          </Link>
        </div>
        <input
          id="login-password"
          name="password"
          type="password"
          autoComplete="current-password"
          placeholder="Enter your password"
          className={INPUT_CLASS}
        />
      </div>

      <button type="submit" className={PRIMARY_BTN_CLASS}>
        Login
      </button>

      <Link href="/dashboard" className={SECONDARY_LINK_CLASS}>
        Continue to Dashboard (Preview)
      </Link>

      <p className="pt-2 text-center text-sm text-fp-text-muted">
        New to FarmPulse?{" "}
        <Link href="/signup" className="font-semibold text-fp-green hover:underline">
          Sign Up
        </Link>
      </p>
    </form>
  );
}

export function SignupForm() {
  const router = useRouter();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    router.push("/dashboard");
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label htmlFor="signup-name" className="block text-sm font-medium text-fp-text">
          Full name
        </label>
        <input
          id="signup-name"
          name="name"
          type="text"
          autoComplete="name"
          placeholder="Musa Abdullahi"
          className={INPUT_CLASS}
        />
      </div>

      <div>
        <label htmlFor="signup-identifier" className="block text-sm font-medium text-fp-text">
          Phone number or email
        </label>
        <input
          id="signup-identifier"
          name="identifier"
          type="text"
          autoComplete="username"
          placeholder="0801 234 5678 or you@example.com"
          className={INPUT_CLASS}
        />
      </div>

      <div>
        <label htmlFor="signup-role" className="block text-sm font-medium text-fp-text">
          Account role
        </label>
        <select id="signup-role" name="role" defaultValue="farmer" className={INPUT_CLASS}>
          <option value="farmer">Farmer</option>
          <option value="buyer">Buyer</option>
          <option value="both">Both Farmer and Buyer</option>
        </select>
      </div>

      <div>
        <label htmlFor="signup-password" className="block text-sm font-medium text-fp-text">
          Password
        </label>
        <input
          id="signup-password"
          name="password"
          type="password"
          autoComplete="new-password"
          placeholder="Create a password"
          className={INPUT_CLASS}
        />
      </div>

      <button type="submit" className={PRIMARY_BTN_CLASS}>
        Create Account
      </button>

      <Link href="/dashboard" className={SECONDARY_LINK_CLASS}>
        Continue to Dashboard (Preview)
      </Link>

      <p className="pt-2 text-center text-sm text-fp-text-muted">
        Already have an account?{" "}
        <Link href="/login" className="font-semibold text-fp-green hover:underline">
          Login
        </Link>
      </p>
    </form>
  );
}
