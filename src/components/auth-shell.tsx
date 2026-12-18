import Link from "next/link";
import type { ReactNode } from "react";

interface AuthShellProps {
  title: string;
  subtitle: string;
  children: ReactNode;
}

export function AuthShell({ title, subtitle, children }: AuthShellProps) {
  return (
    <div className="flex min-h-screen flex-col bg-fp-bg text-fp-text">
      <header className="w-full border-b border-fp-border bg-fp-bg">
        <div className="mx-auto flex max-w-md items-center justify-between px-4 py-2">
          <Link
            href="/"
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
          <Link
            href="/"
            className="inline-flex min-h-12 items-center rounded-lg px-3 text-sm font-medium text-fp-text-muted hover:bg-fp-surface hover:text-fp-green"
          >
            Back to Home
          </Link>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-8">
        <section className="w-full max-w-md rounded-xl border border-fp-border bg-fp-bg p-6">
          <h1 className="text-2xl font-bold tracking-tight text-fp-text">{title}</h1>
          <p className="mt-2 text-sm leading-relaxed text-fp-text-muted">{subtitle}</p>
          <div className="mt-6">{children}</div>
        </section>
      </main>
    </div>
  );
}
