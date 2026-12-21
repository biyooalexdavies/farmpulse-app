"use client";

import { useState, type FormEvent } from "react";
import type { RoleSelection } from "@/lib/auth/validation";

const INPUT_CLASS =
  "mt-1 block min-h-12 w-full rounded-lg border border-fp-border bg-fp-bg px-3 text-base text-fp-text placeholder:text-fp-text-muted focus:border-fp-green focus:outline-2 focus:outline-fp-green";

const ROLE_OPTIONS: ReadonlyArray<{ value: RoleSelection; title: string; detail: string }> = [
  { value: "FARMER", title: "Farmer", detail: "Track crops, get farming advice, sell harvests." },
  { value: "BUYER", title: "Buyer", detail: "Browse verified harvests and pay via escrow." },
  { value: "BOTH", title: "Both Farmer & Buyer", detail: "Switch between both views in 2 taps." },
];

interface OnboardingResponse {
  ok: boolean;
  nextPath?: string;
  error?: string;
}

export function OnboardingForm({ phone }: { phone: string }) {
  const [name, setName] = useState("");
  const [stateName, setStateName] = useState("");
  const [lga, setLga] = useState("");
  const [roleSelection, setRoleSelection] = useState<RoleSelection>("FARMER");
  const [lowDataMode, setLowDataMode] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const isOnboardingValid =
    name.trim().length >= 2 && stateName.trim().length >= 2 && lga.trim().length >= 2;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    const trimmedName = name.trim();
    const trimmedState = stateName.trim();
    const trimmedLga = lga.trim();
    setName(trimmedName);
    setStateName(trimmedState);
    setLga(trimmedLga);
    try {
      const res = await fetch("/api/auth/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: trimmedName,
          state: trimmedState,
          lga: trimmedLga,
          roleSelection,
          lowDataMode,
        }),
      });
      const data = (await res.json()) as OnboardingResponse;
      if (!res.ok || !data.ok) {
        setError(data.error ?? "Could not save profile.");
        return;
      }
      window.location.assign(data.nextPath ?? "/dashboard");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      aria-label="Profile onboarding"
      aria-busy={busy}
      className="space-y-4"
    >
      <p className="text-xs font-medium text-fp-text-muted">Verified phone: {phone}</p>

      <div
        id="onboarding-error"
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
        <label htmlFor="onboarding-name" className="block text-sm font-medium text-fp-text">
          Your name
        </label>
        <input
          id="onboarding-name"
          name="name"
          type="text"
          autoComplete="name"
          required
          aria-invalid={Boolean(error)}
          aria-describedby={error ? "onboarding-error" : undefined}
          value={name}
          onChange={(event) => setName(event.target.value)}
          onBlur={() => setName((prev) => prev.trim())}
          placeholder="Musa Abdullahi"
          className={INPUT_CLASS}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="onboarding-state" className="block text-sm font-medium text-fp-text">
            State
          </label>
          <input
            id="onboarding-state"
            name="state"
            type="text"
            autoComplete="address-level1"
            required
            aria-invalid={Boolean(error)}
            aria-describedby={error ? "onboarding-error" : undefined}
            value={stateName}
            onChange={(event) => setStateName(event.target.value)}
            onBlur={() => setStateName((prev) => prev.trim())}
            placeholder="Kaduna"
            className={INPUT_CLASS}
          />
        </div>
        <div>
          <label htmlFor="onboarding-lga" className="block text-sm font-medium text-fp-text">
            Local Government Area (LGA)
          </label>
          <input
            id="onboarding-lga"
            name="lga"
            type="text"
            autoComplete="address-level2"
            required
            aria-invalid={Boolean(error)}
            aria-describedby={error ? "onboarding-error" : undefined}
            value={lga}
            onChange={(event) => setLga(event.target.value)}
            onBlur={() => setLga((prev) => prev.trim())}
            placeholder="Zaria"
            className={INPUT_CLASS}
          />
        </div>
      </div>

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium text-fp-text">How will you use FarmPulse?</legend>
        {ROLE_OPTIONS.map((option) => {
          const selected = roleSelection === option.value;
          return (
            <label
              key={option.value}
              className={`flex min-h-12 cursor-pointer items-start gap-3 rounded-lg border p-3 transition-colors ${
                selected ? "border-fp-green bg-fp-green-soft" : "border-fp-border bg-fp-bg"
              }`}
            >
              <input
                type="radio"
                name="roleSelection"
                value={option.value}
                checked={selected}
                onChange={() => setRoleSelection(option.value)}
                className="mt-1 h-4 w-4 accent-fp-green"
              />
              <span>
                <span className="block text-sm font-semibold text-fp-text">{option.title}</span>
                <span className="block text-xs text-fp-text-muted">{option.detail}</span>
              </span>
            </label>
          );
        })}
      </fieldset>

      <label className="flex min-h-12 cursor-pointer items-center gap-3 rounded-lg border border-fp-border bg-fp-bg px-3 py-2">
        <input
          type="checkbox"
          checked={lowDataMode}
          onChange={(event) => setLowDataMode(event.target.checked)}
          className="h-5 w-5 accent-fp-green"
        />
        <span className="text-sm text-fp-text">Turn on Low-Data Mode (saves mobile data)</span>
      </label>

      <button
        type="submit"
        disabled={busy || !isOnboardingValid}
        className="inline-flex min-h-12 w-full cursor-pointer items-center justify-center rounded-lg bg-fp-green px-4 text-base font-semibold text-fp-on-green transition-colors hover:bg-fp-green-hover disabled:cursor-not-allowed disabled:opacity-60"
      >
        {busy ? "Saving profile..." : "Continue to FarmPulse"}
      </button>
    </form>
  );
}
