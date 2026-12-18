import Link from "next/link";
import type { ReactNode } from "react";
import { MarketingHeader } from "@/components/marketing-header";

interface MarketingPageShellProps {
  title: string;
  subtitle: string;
  children: ReactNode;
}

const FOOTER_LINKS = [
  { href: "/", label: "Home" },
  { href: "/pricing", label: "Pricing" },
  { href: "/testimonials", label: "Testimonials" },
  { href: "/about", label: "About" },
  { href: "/faq", label: "FAQ" },
  { href: "/login", label: "Login" },
  { href: "/signup", label: "Sign Up" },
] as const;

export function MarketingPageShell({ title, subtitle, children }: MarketingPageShellProps) {
  return (
    <div className="flex min-h-screen flex-col bg-fp-bg text-fp-text">
      <MarketingHeader />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 sm:py-14">
        <div className="max-w-2xl">
          <h1 className="text-3xl font-bold tracking-tight text-fp-text sm:text-4xl">{title}</h1>
          <p className="mt-3 text-base leading-relaxed text-fp-text-muted">{subtitle}</p>
        </div>
        <div className="mt-8">{children}</div>
      </main>
      <footer className="border-t border-fp-border bg-fp-bg">
        <div className="mx-auto flex max-w-5xl flex-col gap-4 px-4 py-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm font-medium text-fp-text-muted">FarmPulse</p>
          <nav aria-label="Footer navigation" className="flex flex-wrap gap-2">
            {FOOTER_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="inline-flex min-h-12 items-center rounded-lg px-3 text-sm font-medium text-fp-text-muted hover:bg-fp-surface hover:text-fp-green"
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>
      </footer>
    </div>
  );
}
