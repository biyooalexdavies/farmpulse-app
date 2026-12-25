"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { MarketingHeader } from "@/components/marketing-header";
import { MARKETING_VIEW_TITLES, type MarketingView } from "@/components/marketing-view-types";
import { AboutView, FaqView, PricingView, TestimonialsView } from "@/components/marketing-views";
import { PrivacyPolicyView, RefundPolicyView, TermsOfServiceView } from "@/components/policy-views";
import { SiteFooter } from "@/components/site-footer";

function HomeHero() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-12 text-center">
      <h1 className="text-4xl font-bold tracking-tight text-fp-text sm:text-5xl">
        Grow Smarter. Sell Every Harvest Safely.
      </h1>
      <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-fp-text-muted sm:text-lg">
        Log crops by voice or text, get clear farming guidance, and sell directly to verified buyers
        with escrow protection.
      </p>
      <div className="mt-8 flex justify-center">
        <Link
          href="/auth"
          className="inline-flex min-h-12 items-center justify-center rounded-lg bg-fp-green px-6 text-base font-semibold text-fp-on-green transition-colors hover:bg-fp-green-hover"
        >
          Get Started Free
        </Link>
      </div>
    </div>
  );
}

export function HomeExperience() {
  const [activeView, setActiveView] = useState<MarketingView>("home");

  useEffect(() => {
    const desiredTitle = MARKETING_VIEW_TITLES[activeView];
    document.title = desiredTitle;
    const titleEl = document.querySelector("title");
    if (!titleEl) return;
    // Re-apply if Next.js streams the initial root <title> after client view switch.
    const observer = new MutationObserver(() => {
      if (document.title !== desiredTitle) {
        document.title = desiredTitle;
      }
    });
    observer.observe(titleEl, { childList: true, characterData: true, subtree: true });
    return () => observer.disconnect();
  }, [activeView]);

  const handleSelectView = (view: MarketingView) => {
    setActiveView(view);
    window.scrollTo({ top: 0, behavior: "auto" });
  };

  const isHome = activeView === "home";

  return (
    <div className="flex min-h-screen flex-col bg-fp-bg text-fp-text">
      <MarketingHeader activeView={activeView} onSelectView={handleSelectView} />
      <main className={isHome ? "flex flex-1 flex-col items-center justify-center" : "flex-1"}>
        {activeView === "home" ? <HomeHero /> : null}
        {activeView === "pricing" ? <PricingView onSelectView={handleSelectView} /> : null}
        {activeView === "testimonials" ? (
          <TestimonialsView onSelectView={handleSelectView} />
        ) : null}
        {activeView === "about" ? <AboutView onSelectView={handleSelectView} /> : null}
        {activeView === "faq" ? <FaqView /> : null}
        {activeView === "privacy" ? <PrivacyPolicyView onSelectView={handleSelectView} /> : null}
        {activeView === "terms" ? <TermsOfServiceView onSelectView={handleSelectView} /> : null}
        {activeView === "refund" ? <RefundPolicyView onSelectView={handleSelectView} /> : null}
      </main>
      <SiteFooter activeView={activeView} onSelectView={handleSelectView} />
    </div>
  );
}
