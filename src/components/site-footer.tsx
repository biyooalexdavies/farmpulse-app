"use client";

import { POLICY_NAV_ITEMS, type MarketingView } from "@/components/marketing-view-types";

interface SiteFooterProps {
  activeView: MarketingView;
  onSelectView: (view: MarketingView) => void;
}

export function SiteFooter({ activeView, onSelectView }: SiteFooterProps) {
  return (
    <footer className="w-full border-t border-fp-border bg-fp-bg">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 py-4 sm:flex-row">
        <p className="text-sm font-medium text-fp-text-muted">© 2026 FarmPulse</p>
        <nav
          aria-label="Legal navigation"
          className="flex flex-wrap items-center justify-center gap-2"
        >
          {POLICY_NAV_ITEMS.map((item) => {
            const active = activeView === item.view;
            return (
              <button
                key={item.view}
                type="button"
                aria-current={active ? "page" : undefined}
                onClick={() => onSelectView(item.view)}
                className={`inline-flex min-h-12 cursor-pointer items-center rounded px-2 text-sm font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fp-green ${
                  active
                    ? "text-fp-text underline underline-offset-4"
                    : "text-fp-text-muted hover:text-fp-text hover:underline hover:underline-offset-4"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      </div>
    </footer>
  );
}
