import Link from "next/link";
import type { ReactNode } from "react";
import type { MarketingView } from "@/components/marketing-view-types";

interface ViewProps {
  onSelectView: (view: MarketingView) => void;
}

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
  },
] as const;

const STORIES = [
  {
    name: "Musa Abdullahi",
    role: "Tomato & Maize Farmer",
    quote:
      "Recording short voice notes on the farm is much faster than writing in a paper notebook, even when my signal drops.",
  },
  {
    name: "Chidinma Okafor",
    role: "Commercial Vegetable Farmer",
    quote:
      "Tracking fertilizer spend alongside harvest listings helps me know my exact profit before a single crate leaves the farm.",
  },
  {
    name: "Tunde Adeyemi",
    role: "Restaurant Procurement Lead",
    quote:
      "Live harvest photos and escrow protection mean our kitchen gets fresh Grade A produce on schedule without deposit risk.",
  },
] as const;

const PILLARS = [
  {
    title: "Voice-First Crop Records",
    description:
      "Farmers can log planting, inputs, and harvests by speaking or typing—even offline in low-signal field zones.",
  },
  {
    title: "Grounded Agronomy Guidance",
    description:
      "Clear, step-by-step crop advice backed by verified agricultural extension manuals with built-in chemical safety checks.",
  },
  {
    title: "Escrow-Protected Harvest Sales",
    description:
      "Verified buyers pay into escrow before pickup, and funds release once delivery is confirmed with a 6-digit code.",
  },
] as const;

const FAQS = [
  {
    question: "Does FarmPulse work when I have no internet on the farm?",
    answer:
      "Yes. You can record text logs and short voice notes offline. They stay saved on your phone and sync automatically once signal returns.",
  },
  {
    question: "Can I use FarmPulse as both a Farmer and a Buyer?",
    answer: "Yes. One account can switch between Farmer and Buyer views without logging out.",
  },
  {
    question: "How does escrow protect my harvest payment?",
    answer:
      "Buyers fund the order in escrow before pickup. Once delivery is confirmed with the 6-digit delivery code, net payout is released to your verified bank or cooperative account.",
  },
  {
    question: "Do I need to download a large app from an app store?",
    answer:
      "No. FarmPulse is a lightweight Progressive Web App that runs right in your mobile browser and installs to your home screen.",
  },
] as const;

function SectionFrame({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <section className="mx-auto w-full max-w-5xl px-4 py-10 sm:py-14">
      <div className="max-w-2xl">
        <h1 className="text-3xl font-bold tracking-tight text-fp-text sm:text-4xl">{title}</h1>
        <p className="mt-3 text-base leading-relaxed text-fp-text-muted">{subtitle}</p>
      </div>
      <div className="mt-8">{children}</div>
    </section>
  );
}

export function PricingView({ onSelectView }: ViewProps) {
  return (
    <SectionFrame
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
              href="/signup"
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
          <button
            type="button"
            onClick={() => onSelectView("faq")}
            className="inline-flex min-h-12 items-center justify-center rounded-lg bg-fp-green px-5 text-sm font-semibold text-fp-on-green hover:bg-fp-green-hover"
          >
            Read FAQ
          </button>
          <button
            type="button"
            onClick={() => onSelectView("home")}
            className="inline-flex min-h-12 items-center justify-center rounded-lg border border-fp-border bg-fp-bg px-5 text-sm font-semibold text-fp-text hover:bg-fp-surface"
          >
            Back to Home
          </button>
        </div>
      </div>
    </SectionFrame>
  );
}

export function TestimonialsView({ onSelectView }: ViewProps) {
  return (
    <SectionFrame
      title="Built for Real Farmers & Buyers"
      subtitle="See how smallholder farmers and commercial buyers use FarmPulse from planting day to protected delivery."
    >
      <div className="grid gap-6 md:grid-cols-3">
        {STORIES.map((story) => (
          <article
            key={story.name}
            className="flex flex-col justify-between rounded-xl border border-fp-border bg-fp-bg p-6"
          >
            <p className="text-base leading-relaxed text-fp-text">&ldquo;{story.quote}&rdquo;</p>
            <div className="mt-6 border-t border-fp-border pt-4">
              <p className="text-sm font-bold text-fp-text">{story.name}</p>
              <p className="text-sm text-fp-green">{story.role}</p>
            </div>
          </article>
        ))}
      </div>
      <div className="mt-10 flex flex-wrap gap-3">
        <Link
          href="/signup"
          className="inline-flex min-h-12 items-center justify-center rounded-lg bg-fp-green px-6 text-sm font-semibold text-fp-on-green hover:bg-fp-green-hover"
        >
          Get Started Free
        </Link>
        <button
          type="button"
          onClick={() => onSelectView("pricing")}
          className="inline-flex min-h-12 items-center justify-center rounded-lg border border-fp-border bg-fp-bg px-6 text-sm font-semibold text-fp-text hover:bg-fp-surface"
        >
          View Pricing
        </button>
      </div>
    </SectionFrame>
  );
}

export function AboutView({ onSelectView }: ViewProps) {
  return (
    <SectionFrame
      title="About FarmPulse"
      subtitle="FarmPulse brings crop tracking, trusted farming guidance, and protected farm-to-buyer commerce into one lightweight mobile web app."
    >
      <div className="grid gap-6 md:grid-cols-3">
        {PILLARS.map((pillar) => (
          <section key={pillar.title} className="rounded-xl border border-fp-border bg-fp-bg p-6">
            <h2 className="text-lg font-bold text-fp-text">{pillar.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-fp-text-muted">{pillar.description}</p>
          </section>
        ))}
      </div>
      <div className="mt-10 rounded-xl border border-fp-border bg-fp-surface p-6">
        <h2 className="text-lg font-bold text-fp-text">Ready to explore FarmPulse?</h2>
        <p className="mt-2 text-sm text-fp-text-muted">
          Create an account in under two minutes or check common questions from farmers and buyers.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link
            href="/signup"
            className="inline-flex min-h-12 items-center justify-center rounded-lg bg-fp-green px-5 text-sm font-semibold text-fp-on-green hover:bg-fp-green-hover"
          >
            Sign Up
          </Link>
          <button
            type="button"
            onClick={() => onSelectView("faq")}
            className="inline-flex min-h-12 items-center justify-center rounded-lg border border-fp-border bg-fp-bg px-5 text-sm font-semibold text-fp-text hover:bg-fp-surface"
          >
            Visit FAQ
          </button>
        </div>
      </div>
    </SectionFrame>
  );
}

export function FaqView() {
  return (
    <SectionFrame
      title="Frequently Asked Questions"
      subtitle="Clear answers about offline crop logging, farming advice, and protected harvest sales."
    >
      <div className="space-y-3">
        {FAQS.map((item) => (
          <details key={item.question} className="rounded-xl border border-fp-border bg-fp-bg p-5">
            <summary className="flex min-h-12 cursor-pointer items-center justify-between gap-4 text-base font-semibold text-fp-text">
              <span>{item.question}</span>
              <span aria-hidden="true" className="text-lg font-bold text-fp-green">
                +
              </span>
            </summary>
            <p className="mt-3 text-sm leading-relaxed text-fp-text-muted">{item.answer}</p>
          </details>
        ))}
      </div>
      <div className="mt-10 flex flex-wrap gap-3">
        <Link
          href="/signup"
          className="inline-flex min-h-12 items-center justify-center rounded-lg bg-fp-green px-6 text-sm font-semibold text-fp-on-green hover:bg-fp-green-hover"
        >
          Create Free Account
        </Link>
        <Link
          href="/login"
          className="inline-flex min-h-12 items-center justify-center rounded-lg border border-fp-border bg-fp-bg px-6 text-sm font-semibold text-fp-text hover:bg-fp-surface"
        >
          Login
        </Link>
      </div>
    </SectionFrame>
  );
}
