import type { Metadata } from "next";
import Link from "next/link";
import { MarketingPageShell } from "@/components/marketing-page-shell";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Pricing",
  description:
    "Explore simple FarmPulse pricing: free crop tracking for smallholder farmers, Pro Farmer upgrades, and escrow commissions for verified harvest sales.",
  path: "/pricing",
});

const PLANS = [
  {
    name: "Farmer Free",
    price: "Free",
    summary: "Voice and text crop logging, offline sync, and daily farming advice.",
    points: [
      "Track unlimited crop plots",
      "Offline text and short voice logs",
      "Escrow-protected harvest listings",
    ],
    ctaLabel: "Start as a Farmer",
    ctaHref: "/signup",
  },
  {
    name: "Pro Farmer",
    price: "Coming Soon",
    summary: "Higher daily photo and voice limits for busy commercial smallholder farms.",
    points: [
      "Expanded daily AI chat and photo checks",
      "Full plot expense and margin summaries",
      "Harvest readiness forecast alerts",
    ],
    ctaLabel: "Create Account",
    ctaHref: "/signup",
  },
  {
    name: "Verified Buyer",
    price: "Escrow Fee",
    summary: "Direct access to live-verified farm listings with protected payments and delivery.",
    points: [
      "Filter listings by crop, grade, and state",
      "Ring-fenced escrow until delivery code",
      "Booked logistics or self-pickup",
    ],
    ctaLabel: "Join as a Buyer",
    ctaHref: "/signup",
  },
] as const;

export default function PricingPage() {
  return (
    <MarketingPageShell
      title="Simple, Transparent Pricing"
      subtitle="Start free on your phone. Pay small commissions only when an escrow harvest sale succeeds."
    >
      <div className="grid gap-6 md:grid-cols-3">
        {PLANS.map((plan) => (
          <section
            key={plan.name}
            className="flex flex-col justify-between rounded-xl border border-fp-border bg-fp-bg p-6"
          >
            <div>
              <h2 className="text-xl font-bold text-fp-text">{plan.name}</h2>
              <p className="mt-2 text-2xl font-bold text-fp-green">{plan.price}</p>
              <p className="mt-3 text-sm leading-relaxed text-fp-text-muted">{plan.summary}</p>
              <ul className="mt-4 space-y-2 text-sm text-fp-text">
                {plan.points.map((point) => (
                  <li key={point} className="flex items-start gap-2">
                    <span aria-hidden="true" className="font-bold text-fp-green">
                      ✓
                    </span>
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>
            <Link
              href={plan.ctaHref}
              className="mt-6 inline-flex min-h-12 w-full items-center justify-center rounded-lg bg-fp-green px-4 text-sm font-semibold text-fp-on-green transition-colors hover:bg-fp-green-hover"
            >
              {plan.ctaLabel}
            </Link>
          </section>
        ))}
      </div>

      <div className="mt-10 rounded-xl border border-fp-border bg-fp-surface p-6">
        <h2 className="text-lg font-bold text-fp-text">Questions about escrow commissions?</h2>
        <p className="mt-2 text-sm text-fp-text-muted">
          Read our plain-English answers on payouts, verification, and delivery rules.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link
            href="/faq"
            className="inline-flex min-h-12 items-center justify-center rounded-lg bg-fp-green px-5 text-sm font-semibold text-fp-on-green hover:bg-fp-green-hover"
          >
            Read FAQ
          </Link>
          <Link
            href="/"
            className="inline-flex min-h-12 items-center justify-center rounded-lg border border-fp-border bg-fp-bg px-5 text-sm font-semibold text-fp-text hover:bg-fp-surface"
          >
            Back to Home
          </Link>
        </div>
      </div>
    </MarketingPageShell>
  );
}
