"use client";

import Link from "next/link";
import { useState } from "react";
import { MARKETING_NAV_ITEMS, type MarketingView } from "@/components/marketing-view-types";

interface MarketingHeaderProps {
  activeView: MarketingView;
  onSelectView: (view: MarketingView) => void;
}

function BrandLogo({ onSelectHome }: { onSelectHome: () => void }) {
  return (
    <Link
      href="/"
      onClick={(event) => {
        event.preventDefault();
        onSelectHome();
      }}
      className="inline-flex min-h-12 items-center gap-2 rounded-lg px-1 text-lg font-bold tracking-tight text-fp-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fp-green"
    >
      <svg
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
        className="shrink-0 text-fp-green"
      >
        <path
          d="M12 21V11M12 11C12 7 15 4 20 4C20 9 17 12 12 12M12 14C12 10 9 7 4 7C4 12 7 15 12 15"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span>FarmPulse</span>
    </Link>
  );
}

export function MarketingHeader({ activeView, onSelectView }: MarketingHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  const selectView = (view: MarketingView) => {
    onSelectView(view);
    setMenuOpen(false);
  };

  return (
    <header className="w-full border-b border-fp-border bg-fp-bg">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-2">
        <BrandLogo onSelectHome={() => selectView("home")} />

        <nav aria-label="Primary navigation" className="hidden items-center gap-2 md:flex">
          {MARKETING_NAV_ITEMS.map((item) => {
            const active = activeView === item.view;
            return (
              <button
                key={item.view}
                type="button"
                aria-current={active ? "page" : undefined}
                onClick={() => selectView(item.view)}
                className={`inline-flex min-h-12 cursor-pointer items-center rounded-lg px-3 text-sm font-medium transition-colors ${
                  active
                    ? "bg-fp-green-soft text-fp-green"
                    : "text-fp-text hover:bg-fp-surface hover:text-fp-green"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          <Link
            href="/login"
            className="inline-flex min-h-12 items-center justify-center rounded-lg border border-fp-border bg-fp-bg px-4 text-sm font-semibold text-fp-text transition-colors hover:bg-fp-surface"
          >
            Login
          </Link>
          <Link
            href="/signup"
            className="inline-flex min-h-12 items-center justify-center rounded-lg bg-fp-green px-4 text-sm font-semibold text-fp-on-green transition-colors hover:bg-fp-green-hover"
          >
            Sign Up
          </Link>
        </div>

        <button
          type="button"
          aria-expanded={menuOpen}
          aria-controls="mobile-marketing-nav"
          aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
          onClick={() => setMenuOpen((prev) => !prev)}
          className="inline-flex min-h-12 min-w-12 items-center justify-center rounded-lg border border-fp-border bg-fp-bg text-fp-text md:hidden"
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            {menuOpen ? (
              <path
                d="M6 6L18 18M18 6L6 18"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
            ) : (
              <path
                d="M4 7H20M4 12H20M4 17H20"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
            )}
          </svg>
        </button>
      </div>

      {menuOpen ? (
        <nav
          id="mobile-marketing-nav"
          aria-label="Mobile navigation"
          className="border-t border-fp-border bg-fp-bg px-4 py-3 md:hidden"
        >
          <div className="flex flex-col gap-2">
            {MARKETING_NAV_ITEMS.map((item) => {
              const active = activeView === item.view;
              return (
                <button
                  key={item.view}
                  type="button"
                  aria-current={active ? "page" : undefined}
                  onClick={() => selectView(item.view)}
                  className={`inline-flex min-h-12 w-full cursor-pointer items-center rounded-lg px-3 text-left text-base font-medium ${
                    active
                      ? "bg-fp-green-soft text-fp-green"
                      : "text-fp-text hover:bg-fp-surface hover:text-fp-green"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
            <div className="mt-2 flex flex-col gap-2 border-t border-fp-border pt-3">
              <Link
                href="/login"
                onClick={() => setMenuOpen(false)}
                className="inline-flex min-h-12 w-full items-center justify-center rounded-lg border border-fp-border bg-fp-bg px-4 text-base font-semibold text-fp-text"
              >
                Login
              </Link>
              <Link
                href="/signup"
                onClick={() => setMenuOpen(false)}
                className="inline-flex min-h-12 w-full items-center justify-center rounded-lg bg-fp-green px-4 text-base font-semibold text-fp-on-green hover:bg-fp-green-hover"
              >
                Sign Up
              </Link>
            </div>
          </div>
        </nav>
      ) : null}
    </header>
  );
}
