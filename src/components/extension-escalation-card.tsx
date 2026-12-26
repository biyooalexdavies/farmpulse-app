"use client";

import type { EscalationCard } from "@/lib/ai/validation";

const REASON_LABELS: Readonly<Record<EscalationCard["reason"], string>> = {
  severe_outbreak: "Severe Outbreak Check",
  photo_clarity_failed: "Photo Unclear — Extension Support",
  unresolved_multi_turn: "Field Inspection Recommended",
};

export function ExtensionEscalationCard({ card }: { card: EscalationCard }) {
  return (
    <aside
      data-testid="extension-escalation-card"
      aria-label="Regional agricultural extension contact"
      className="mt-3 rounded-xl border border-amber-400 bg-amber-50 p-3 text-xs text-amber-950"
    >
      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <span className="font-bold">{REASON_LABELS[card.reason]}</span>
        <span className="rounded-full bg-amber-200 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-950">
          {card.agroZone}
        </span>
      </div>
      <p className="mt-1.5 text-xs leading-relaxed text-amber-900">{card.disclaimer}</p>
      <div className="mt-2 rounded-lg border border-amber-300 bg-white/80 p-2.5">
        <p className="font-bold text-fp-text">{card.officeName}</p>
        <p className="text-[11px] text-fp-text-muted">State: {card.state}</p>
        {card.phone ? (
          <p className="mt-1 text-xs font-semibold text-fp-green">Phone: {card.phone}</p>
        ) : (
          <p className="mt-1 text-[11px] text-fp-text-muted">
            Direct hotline number pending State ADP verification. Visit your nearest LGA Agriculture
            Unit or State ADP desk.
          </p>
        )}
      </div>
      <ol className="mt-2 list-decimal space-y-1 pl-4 text-[11px] leading-relaxed text-amber-950">
        {card.nextSteps.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>
    </aside>
  );
}
