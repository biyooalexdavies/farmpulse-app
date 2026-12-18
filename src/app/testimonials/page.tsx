import type { Metadata } from "next";
import Link from "next/link";
import { MarketingPageShell } from "@/components/marketing-page-shell";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Testimonials",
  description:
    "See how smallholder farmers and commercial produce buyers use FarmPulse for offline crop records, agronomy guidance, and protected deliveries.",
  path: "/testimonials",
});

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

export default function TestimonialsPage() {
  return (
    <MarketingPageShell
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
        <Link
          href="/pricing"
          className="inline-flex min-h-12 items-center justify-center rounded-lg border border-fp-border bg-fp-bg px-6 text-sm font-semibold text-fp-text hover:bg-fp-surface"
        >
          View Pricing
        </Link>
      </div>
    </MarketingPageShell>
  );
}
