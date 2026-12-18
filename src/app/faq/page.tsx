import type { Metadata } from "next";
import Link from "next/link";
import { MarketingPageShell } from "@/components/marketing-page-shell";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "FAQ",
  description:
    "Answers to common questions about offline crop logging, Farmer and Buyer dual-role accounts, escrow payout protection, and installing the FarmPulse PWA.",
  path: "/faq",
});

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

export default function FaqPage() {
  return (
    <MarketingPageShell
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
    </MarketingPageShell>
  );
}
