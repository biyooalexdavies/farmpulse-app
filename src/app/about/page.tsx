import type { Metadata } from "next";
import Link from "next/link";
import { MarketingPageShell } from "@/components/marketing-page-shell";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "About",
  description:
    "Learn how FarmPulse combines voice-first crop tracking, grounded agronomy guidance, and escrow-protected harvest sales in one mobile web app.",
  path: "/about",
});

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

export default function AboutPage() {
  return (
    <MarketingPageShell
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
          <Link
            href="/faq"
            className="inline-flex min-h-12 items-center justify-center rounded-lg border border-fp-border bg-fp-bg px-5 text-sm font-semibold text-fp-text hover:bg-fp-surface"
          >
            Visit FAQ
          </Link>
        </div>
      </div>
    </MarketingPageShell>
  );
}
