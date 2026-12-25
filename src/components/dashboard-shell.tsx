"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import {
  AiChatComposer,
  AiChatMessages,
  type AiChatApiResponse,
  type ChatMessage,
} from "@/components/ai-chat-panel";
import { AuthProvider, useAuth } from "@/components/auth-provider";
import { DashboardSidebar } from "@/components/dashboard-sidebar";
import type { PublicUser } from "@/lib/auth/serialize";
import type { ActiveRoleValue } from "@/lib/auth/validation";

const FARMER_BOTTOM_TABS = ["AI Chat", "Crops", "Listings", "Orders"] as const;
const BUYER_BOTTOM_TABS = ["Marketplace", "Orders", "Saved", "Profile"] as const;

function makeMessageId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function DashboardShellContent() {
  const router = useRouter();
  const { user, switchingRole, authError, clearAuthError, switchRole, signOut } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [desktopCollapsed, setDesktopCollapsed] = useState(false);
  const [roleMenuOpen, setRoleMenuOpen] = useState(false);
  const [prompt, setPrompt] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [chatBusy, setChatBusy] = useState(false);

  const canSwitch = user.hasFarmerRole && user.hasBuyerRole;
  const bottomTabs = user.activeRole === "BUYER" ? BUYER_BOTTOM_TABS : FARMER_BOTTOM_TABS;

  async function sendChatMessage(text: string, ageConfirmed18Plus: boolean) {
    setChatBusy(true);
    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text, ageConfirmed18Plus }),
      });
      if (res.status === 401) {
        router.push("/auth");
        return;
      }
      const data = (await res.json()) as AiChatApiResponse;
      if (!res.ok || !data.ok) {
        setMessages((prev) => [
          ...prev,
          {
            id: makeMessageId(),
            role: "assistant",
            content: data.error ?? "Could not reach FarmPulse AI. Please try again.",
            isError: true,
          },
        ]);
        return;
      }
      setMessages((prev) => [
        ...prev,
        {
          id: makeMessageId(),
          role: "assistant",
          content: data.reply ?? "",
          blocked: data.blocked,
          requiresAgeConfirmation: data.requiresAgeConfirmation,
          originalPrompt: data.requiresAgeConfirmation ? text : undefined,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: makeMessageId(),
          role: "assistant",
          content: "Network error. Check your signal and try again.",
          isError: true,
        },
      ]);
    } finally {
      setChatBusy(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = prompt.trim();
    if (!trimmed || chatBusy) return;
    setPrompt("");
    setMessages((prev) => [...prev, { id: makeMessageId(), role: "user", content: trimmed }]);
    void sendChatMessage(trimmed, false);
  }

  function handleConfirm18Plus(messageId: string, originalPrompt: string) {
    if (!originalPrompt || chatBusy) return;
    setMessages((prev) =>
      prev.map((item) =>
        item.id === messageId ? { ...item, requiresAgeConfirmation: false } : item,
      ),
    );
    void sendChatMessage(originalPrompt, true);
  }

  async function handleSwitchRole(targetRole: ActiveRoleValue) {
    setRoleMenuOpen(false);
    await switchRole(targetRole);
  }

  return (
    <div className="flex h-dvh min-h-screen w-full overflow-hidden bg-fp-bg text-fp-text">
      <DashboardSidebar
        user={user}
        mobileOpen={mobileOpen}
        desktopCollapsed={desktopCollapsed}
        switchingRole={switchingRole}
        onCloseMobile={() => setMobileOpen(false)}
        onToggleDesktop={() => setDesktopCollapsed((prev) => !prev)}
        onSwitchRole={(role) => void handleSwitchRole(role)}
        onSignOut={() => void signOut()}
      />

      <div className="flex min-w-0 flex-1 flex-col bg-fp-bg">
        <header className="relative flex items-center justify-between gap-2 border-b border-fp-border bg-fp-bg px-4 py-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-expanded={mobileOpen}
              aria-controls="mobile-dashboard-sidebar"
              aria-label="Open sidebar"
              onClick={() => setMobileOpen(true)}
              className="inline-flex min-h-12 min-w-12 items-center justify-center rounded-lg border border-fp-border bg-fp-bg text-fp-text hover:bg-fp-surface md:hidden"
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                  d="M4 7H20M4 12H20M4 17H20"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            </button>

            {desktopCollapsed ? (
              <button
                type="button"
                aria-label="Expand sidebar"
                onClick={() => setDesktopCollapsed(false)}
                className="hidden min-h-12 min-w-12 items-center justify-center rounded-lg border border-fp-border bg-fp-bg text-fp-text hover:bg-fp-surface md:inline-flex"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path
                    d="M9 6L15 12L9 18"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
            ) : null}

            <h1 className="text-base font-bold text-fp-text">
              {user.activeRole === "BUYER" ? "Buyer Marketplace" : "Farmer Dashboard"}
            </h1>
          </div>

          {canSwitch ? (
            <div className="relative">
              <button
                type="button"
                aria-expanded={roleMenuOpen}
                aria-haspopup="menu"
                aria-controls="profile-role-menu"
                aria-label="Profile role menu"
                disabled={switchingRole}
                onClick={() => setRoleMenuOpen((prev) => !prev)}
                className="inline-flex min-h-12 items-center gap-1 rounded-lg border border-fp-green bg-fp-green-soft px-3 text-sm font-semibold text-fp-green"
              >
                <span>{user.activeRole === "BUYER" ? "Buyer" : "Farmer"}</span>
                <span aria-hidden="true">▾</span>
              </button>

              {roleMenuOpen ? (
                <div
                  id="profile-role-menu"
                  role="menu"
                  aria-label="Switch account role"
                  className="absolute right-0 z-30 mt-2 w-48 rounded-lg border border-fp-border bg-fp-bg p-1 shadow-md"
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => void handleSwitchRole("FARMER")}
                    className="flex min-h-12 w-full items-center rounded-md px-3 text-left text-sm font-medium text-fp-text hover:bg-fp-surface"
                  >
                    Farmer View
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => void handleSwitchRole("BUYER")}
                    className="flex min-h-12 w-full items-center rounded-md px-3 text-left text-sm font-medium text-fp-text hover:bg-fp-surface"
                  >
                    Buyer View
                  </button>
                </div>
              ) : null}
            </div>
          ) : null}
        </header>

        <div
          role="alert"
          aria-live="assertive"
          aria-atomic="true"
          className={
            authError
              ? "flex items-center justify-between gap-2 border-b border-fp-border bg-fp-surface px-4 py-2 text-sm text-fp-text"
              : "sr-only"
          }
        >
          <span>{authError ?? ""}</span>
          {authError ? (
            <button
              type="button"
              onClick={clearAuthError}
              className="inline-flex min-h-12 shrink-0 items-center rounded-lg px-3 text-xs font-semibold text-fp-green hover:underline"
            >
              Dismiss
            </button>
          ) : null}
        </div>

        <main
          aria-label="Dashboard main content"
          data-active-role={user.activeRole}
          className="flex-1 overflow-y-auto bg-fp-bg px-4 py-6"
        >
          {user.activeRole === "FARMER" ? (
            <AiChatMessages
              messages={messages}
              busy={chatBusy}
              onConfirm18Plus={handleConfirm18Plus}
            />
          ) : null}
        </main>

        {user.activeRole === "FARMER" ? (
          <AiChatComposer
            prompt={prompt}
            busy={chatBusy}
            onPromptChange={setPrompt}
            onPromptBlur={() => setPrompt((prev) => prev.trim())}
            onSubmit={handleSubmit}
          />
        ) : null}

        <nav
          aria-label="Bottom navigation"
          className="grid grid-cols-4 border-t border-fp-border bg-fp-bg md:hidden"
        >
          {bottomTabs.map((tab, index) => (
            <button
              key={tab}
              type="button"
              aria-current={index === 0 ? "page" : undefined}
              className={`flex min-h-12 cursor-pointer items-center justify-center px-1 text-xs font-semibold ${
                index === 0 ? "bg-fp-green-soft text-fp-green" : "text-fp-text-muted"
              }`}
            >
              {tab}
            </button>
          ))}
        </nav>
      </div>
    </div>
  );
}

export function DashboardShell({ initialUser }: { initialUser: PublicUser }) {
  return (
    <AuthProvider initialUser={initialUser}>
      <DashboardShellContent />
    </AuthProvider>
  );
}
