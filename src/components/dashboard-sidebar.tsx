"use client";

import Link from "next/link";

interface DashboardSidebarProps {
  mobileOpen: boolean;
  desktopCollapsed: boolean;
  onCloseMobile: () => void;
  onToggleDesktop: () => void;
}

const SIDEBAR_LINKS = [
  { href: "/dashboard", label: "Chat Workspace", active: true },
  { href: "/", label: "Home", active: false },
  { href: "/pricing", label: "Pricing", active: false },
  { href: "/faq", label: "FAQ", active: false },
] as const;

function SidebarContent({
  onNavigate,
  onCloseMobile,
  onToggleDesktop,
  showMobileClose,
}: {
  onNavigate: () => void;
  onCloseMobile: () => void;
  onToggleDesktop: () => void;
  showMobileClose: boolean;
}) {
  return (
    <div className="flex h-full flex-col justify-between bg-fp-bg p-4">
      <div>
        <div className="flex items-center justify-between gap-2 border-b border-fp-border pb-3">
          <Link
            href="/"
            onClick={onNavigate}
            className="inline-flex min-h-12 items-center gap-2 rounded-lg px-1 text-lg font-bold tracking-tight text-fp-text"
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

          {showMobileClose ? (
            <button
              type="button"
              aria-label="Close sidebar"
              onClick={onCloseMobile}
              className="inline-flex min-h-12 min-w-12 items-center justify-center rounded-lg border border-fp-border text-fp-text hover:bg-fp-surface"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                  d="M6 6L18 18M18 6L6 18"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            </button>
          ) : (
            <button
              type="button"
              aria-label="Collapse sidebar"
              onClick={onToggleDesktop}
              className="inline-flex min-h-12 min-w-12 items-center justify-center rounded-lg border border-fp-border text-fp-text hover:bg-fp-surface"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                  d="M15 6L9 12L15 18"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          )}
        </div>

        <nav aria-label="Dashboard sidebar" className="mt-4 flex flex-col gap-2">
          {SIDEBAR_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={item.active ? "page" : undefined}
              onClick={onNavigate}
              className={`inline-flex min-h-12 items-center rounded-lg px-3 text-sm font-medium transition-colors ${
                item.active
                  ? "bg-fp-green-soft text-fp-green"
                  : "text-fp-text hover:bg-fp-surface hover:text-fp-green"
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </div>

      <div className="border-t border-fp-border pt-3">
        <Link
          href="/login"
          onClick={onNavigate}
          className="inline-flex min-h-12 w-full items-center justify-center rounded-lg border border-fp-border bg-fp-bg px-4 text-sm font-semibold text-fp-text hover:bg-fp-surface"
        >
          Sign Out
        </Link>
      </div>
    </div>
  );
}

export function DashboardSidebar({
  mobileOpen,
  desktopCollapsed,
  onCloseMobile,
  onToggleDesktop,
}: DashboardSidebarProps) {
  return (
    <>
      {!desktopCollapsed ? (
        <aside
          aria-label="Left sidebar"
          className="hidden w-64 shrink-0 border-r border-fp-border bg-fp-bg md:block"
        >
          <SidebarContent
            onNavigate={() => {}}
            onCloseMobile={onCloseMobile}
            onToggleDesktop={onToggleDesktop}
            showMobileClose={false}
          />
        </aside>
      ) : null}

      {mobileOpen ? (
        <div className="fixed inset-0 z-40 flex md:hidden">
          <aside
            id="mobile-dashboard-sidebar"
            aria-label="Mobile left sidebar"
            className="h-full w-72 max-w-[85vw] border-r border-fp-border bg-fp-bg shadow-lg"
          >
            <SidebarContent
              onNavigate={onCloseMobile}
              onCloseMobile={onCloseMobile}
              onToggleDesktop={onToggleDesktop}
              showMobileClose={true}
            />
          </aside>
          <button
            type="button"
            aria-label="Dismiss sidebar overlay"
            onClick={onCloseMobile}
            className="flex-1 bg-black/25"
          />
        </div>
      ) : null}
    </>
  );
}
