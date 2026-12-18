"use client";

import { useState, type FormEvent } from "react";
import { DashboardSidebar } from "@/components/dashboard-sidebar";

export function DashboardShell() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [desktopCollapsed, setDesktopCollapsed] = useState(false);
  const [prompt, setPrompt] = useState("");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (prompt.trim().length === 0) {
      return;
    }
    setPrompt("");
  }

  return (
    <div className="flex h-dvh min-h-screen w-full overflow-hidden bg-fp-bg text-fp-text">
      <DashboardSidebar
        mobileOpen={mobileOpen}
        desktopCollapsed={desktopCollapsed}
        onCloseMobile={() => setMobileOpen(false)}
        onToggleDesktop={() => setDesktopCollapsed((prev) => !prev)}
      />

      <div className="flex min-w-0 flex-1 flex-col bg-fp-bg">
        <header className="flex items-center justify-between gap-2 border-b border-fp-border bg-fp-bg px-4 py-2">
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

            <h1 className="text-base font-bold text-fp-text">Dashboard</h1>
          </div>
        </header>

        <main
          aria-label="Dashboard main content"
          className="flex-1 overflow-y-auto bg-fp-bg px-4 py-6"
        />

        <div className="border-t border-fp-border bg-fp-bg px-4 py-3">
          <form onSubmit={handleSubmit} className="mx-auto flex max-w-3xl items-center gap-2">
            <label htmlFor="dashboard-chat-input" className="sr-only">
              Ask FarmPulse AI
            </label>
            <input
              id="dashboard-chat-input"
              name="prompt"
              type="text"
              value={prompt}
              onChange={(event) => setPrompt(event.target.value)}
              placeholder="Ask about your crops or log an activity..."
              className="min-h-12 min-w-0 flex-1 rounded-lg border border-fp-border bg-fp-bg px-3 text-base text-fp-text placeholder:text-fp-text-muted focus:border-fp-green focus:outline-2 focus:outline-fp-green"
            />
            <button
              type="submit"
              className="inline-flex min-h-12 shrink-0 items-center justify-center rounded-lg bg-fp-green px-5 text-base font-semibold text-fp-on-green transition-colors hover:bg-fp-green-hover"
            >
              Send
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
