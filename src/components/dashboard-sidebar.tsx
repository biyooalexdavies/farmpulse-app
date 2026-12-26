"use client";

import Image from "next/image";
import Link from "next/link";
import type { ChatThreadSummary } from "@/lib/ai/chat-history";
import type { PublicUser } from "@/lib/auth/serialize";
import type { ActiveRoleValue } from "@/lib/auth/validation";

export type FarmerDashboardTab = "chat" | "crops" | "listings" | "orders";
export type BuyerDashboardTab = "marketplace" | "orders";

interface DashboardSidebarProps {
  user: PublicUser;
  mobileOpen: boolean;
  desktopCollapsed: boolean;
  switchingRole: boolean;
  farmerTab: FarmerDashboardTab;
  threads: ChatThreadSummary[];
  activeThreadId: string | null;
  onSelectFarmerTab: (tab: FarmerDashboardTab) => void;
  onNewChat: () => void;
  onSelectThread: (threadId: string) => void;
  onCloseMobile: () => void;
  onToggleDesktop: () => void;
  onSwitchRole: (role: ActiveRoleValue) => void;
  onSignOut: () => void;
}

const BUYER_NAV = [
  { href: "/dashboard", label: "Marketplace", active: true },
  { href: "/", label: "Home", active: false },
] as const;

function SidebarBody({
  user,
  switchingRole,
  showMobileClose,
  farmerTab,
  threads,
  activeThreadId,
  onSelectFarmerTab,
  onNewChat,
  onSelectThread,
  onNavigate,
  onCloseMobile,
  onToggleDesktop,
  onSwitchRole,
  onSignOut,
}: Omit<DashboardSidebarProps, "mobileOpen" | "desktopCollapsed"> & {
  showMobileClose: boolean;
  onNavigate: () => void;
}) {
  const canSwitch = user.hasFarmerRole && user.hasBuyerRole;
  const nextRole: ActiveRoleValue = user.activeRole === "FARMER" ? "BUYER" : "FARMER";

  return (
    <div className="flex h-full flex-col justify-between bg-fp-bg p-4">
      <div className="flex min-h-0 flex-1 flex-col">
        <div className="flex items-center justify-between gap-2 border-b border-fp-border pb-3">
          <Link
            href="/"
            onClick={onNavigate}
            className="inline-flex min-h-12 items-center gap-2 rounded-lg px-1 text-lg font-bold tracking-tight text-fp-text"
          >
            <Image
              src="/logo.png"
              width={28}
              height={28}
              alt=""
              priority
              className="shrink-0 object-contain"
            />
            <span>FarmPulse</span>
          </Link>

          <button
            type="button"
            aria-label={showMobileClose ? "Close sidebar" : "Collapse sidebar"}
            onClick={showMobileClose ? onCloseMobile : onToggleDesktop}
            className="inline-flex min-h-12 min-w-12 items-center justify-center rounded-lg border border-fp-border text-fp-text hover:bg-fp-surface"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              {showMobileClose ? (
                <path
                  d="M6 6L18 18M18 6L6 18"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              ) : (
                <path
                  d="M15 6L9 12L15 18"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}
            </svg>
          </button>
        </div>

        <div className="mt-3 rounded-lg border border-fp-border bg-fp-surface p-3">
          <p className="truncate text-sm font-bold text-fp-text">{user.name ?? user.phone}</p>
          <p className="truncate text-xs text-fp-text-muted">
            {[user.lga, user.state].filter(Boolean).join(", ") || user.phone}
          </p>
          <p className="mt-1 inline-block rounded bg-fp-green-soft px-2 py-0.5 text-xs font-semibold text-fp-green">
            {user.activeRole === "BUYER" ? "Buyer Profile" : "Farmer Profile"}
          </p>
          {canSwitch ? (
            <button
              type="button"
              disabled={switchingRole}
              onClick={() => {
                onSwitchRole(nextRole);
                onNavigate();
              }}
              className="mt-3 inline-flex min-h-12 w-full items-center justify-center rounded-lg border border-fp-green bg-fp-bg px-3 text-xs font-semibold text-fp-green hover:bg-fp-green-soft disabled:opacity-60"
            >
              {nextRole === "BUYER" ? "Switch to Buyer View" : "Switch to Farmer View"}
            </button>
          ) : null}
        </div>

        <nav aria-label="Dashboard sidebar" className="mt-4 flex flex-col gap-2">
          {user.activeRole === "FARMER" ? (
            <>
              <button
                type="button"
                aria-current={farmerTab === "chat" ? "page" : undefined}
                onClick={() => {
                  onSelectFarmerTab("chat");
                  onNavigate();
                }}
                className={`inline-flex min-h-12 cursor-pointer items-center rounded-lg px-3 text-left text-sm font-medium transition-colors ${
                  farmerTab === "chat"
                    ? "bg-fp-green-soft text-fp-green"
                    : "text-fp-text hover:bg-fp-surface hover:text-fp-green"
                }`}
              >
                AI Chat
              </button>
              <button
                type="button"
                aria-current={farmerTab === "crops" ? "page" : undefined}
                onClick={() => {
                  onSelectFarmerTab("crops");
                  onNavigate();
                }}
                className={`inline-flex min-h-12 cursor-pointer items-center rounded-lg px-3 text-left text-sm font-medium transition-colors ${
                  farmerTab === "crops"
                    ? "bg-fp-green-soft text-fp-green"
                    : "text-fp-text hover:bg-fp-surface hover:text-fp-green"
                }`}
              >
                Crops
              </button>
              <button
                type="button"
                aria-current={farmerTab === "listings" ? "page" : undefined}
                onClick={() => {
                  onSelectFarmerTab("listings");
                  onNavigate();
                }}
                className={`inline-flex min-h-12 cursor-pointer items-center rounded-lg px-3 text-left text-sm font-medium transition-colors ${
                  farmerTab === "listings"
                    ? "bg-fp-green-soft text-fp-green"
                    : "text-fp-text hover:bg-fp-surface hover:text-fp-green"
                }`}
              >
                Listings
              </button>
              <button
                type="button"
                aria-current={farmerTab === "orders" ? "page" : undefined}
                onClick={() => {
                  onSelectFarmerTab("orders");
                  onNavigate();
                }}
                className={`inline-flex min-h-12 cursor-pointer items-center rounded-lg px-3 text-left text-sm font-medium transition-colors ${
                  farmerTab === "orders"
                    ? "bg-fp-green-soft text-fp-green"
                    : "text-fp-text hover:bg-fp-surface hover:text-fp-green"
                }`}
              >
                Orders
              </button>
              <Link
                href="/"
                onClick={onNavigate}
                className="inline-flex min-h-12 items-center rounded-lg px-3 text-sm font-medium text-fp-text transition-colors hover:bg-fp-surface hover:text-fp-green"
              >
                Home
              </Link>
            </>
          ) : (
            BUYER_NAV.map((item) => (
              <Link
                key={item.label}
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
            ))
          )}
        </nav>

        {user.activeRole === "FARMER" && farmerTab === "chat" ? (
          <div className="mt-4 flex min-h-0 flex-1 flex-col border-t border-fp-border pt-3">
            <button
              type="button"
              onClick={() => {
                onNewChat();
                onNavigate();
              }}
              className="inline-flex min-h-12 w-full cursor-pointer items-center justify-center rounded-lg bg-fp-green px-3 text-sm font-semibold text-fp-on-green transition-colors hover:bg-fp-green-hover"
            >
              + New Chat
            </button>

            <p className="mt-3 px-1 text-xs font-semibold tracking-wide text-fp-text-muted uppercase">
              Chat History
            </p>
            <div
              aria-label="Chat history"
              className="mt-2 flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto"
            >
              {threads.length === 0 ? (
                <p className="px-1 text-xs text-fp-text-muted">No saved chats yet.</p>
              ) : (
                threads.map((thread) => {
                  const isActive = thread.id === activeThreadId;
                  return (
                    <button
                      key={thread.id}
                      type="button"
                      onClick={() => {
                        onSelectThread(thread.id);
                        onNavigate();
                      }}
                      className={`min-h-12 w-full cursor-pointer truncate rounded-lg px-3 text-left text-sm transition-colors ${
                        isActive
                          ? "bg-fp-green-soft font-semibold text-fp-green"
                          : "text-fp-text hover:bg-fp-surface"
                      }`}
                      title={thread.title}
                    >
                      {thread.title}
                    </button>
                  );
                })
              )}
            </div>
          </div>
        ) : null}
      </div>

      <div className="border-t border-fp-border pt-3">
        <button
          type="button"
          onClick={onSignOut}
          className="inline-flex min-h-12 w-full items-center justify-center rounded-lg border border-fp-border bg-fp-bg px-4 text-sm font-semibold text-fp-text hover:bg-fp-surface"
        >
          Sign Out
        </button>
      </div>
    </div>
  );
}

export function DashboardSidebar({
  user,
  mobileOpen,
  desktopCollapsed,
  switchingRole,
  farmerTab,
  threads,
  activeThreadId,
  onSelectFarmerTab,
  onNewChat,
  onSelectThread,
  onCloseMobile,
  onToggleDesktop,
  onSwitchRole,
  onSignOut,
}: DashboardSidebarProps) {
  const sharedProps = {
    user,
    switchingRole,
    farmerTab,
    threads,
    activeThreadId,
    onSelectFarmerTab,
    onNewChat,
    onSelectThread,
    onCloseMobile,
    onToggleDesktop,
    onSwitchRole,
    onSignOut,
  };

  return (
    <>
      {!desktopCollapsed ? (
        <aside
          aria-label="Left sidebar"
          className="hidden w-64 shrink-0 border-r border-fp-border bg-fp-bg md:block"
        >
          <SidebarBody {...sharedProps} showMobileClose={false} onNavigate={() => {}} />
        </aside>
      ) : null}

      {mobileOpen ? (
        <div className="fixed inset-0 z-40 flex md:hidden">
          <aside
            id="mobile-dashboard-sidebar"
            aria-label="Mobile left sidebar"
            className="h-full w-72 max-w-[85vw] border-r border-fp-border bg-fp-bg shadow-lg"
          >
            <SidebarBody {...sharedProps} showMobileClose={true} onNavigate={onCloseMobile} />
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
