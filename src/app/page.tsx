import Link from "next/link";
import { MarketingHeader } from "@/components/marketing-header";

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col bg-fp-bg text-fp-text">
      <MarketingHeader />
      <main className="flex flex-1 flex-col items-center justify-center px-4 py-12 text-center">
        <div className="mx-auto max-w-2xl">
          <h1 className="text-4xl font-bold tracking-tight text-fp-text sm:text-5xl">
            Grow Smarter. Sell Every Harvest Safely.
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-fp-text-muted sm:text-lg">
            Log crops by voice or text, get clear farming guidance, and sell directly to verified
            buyers with escrow protection.
          </p>
          <div className="mt-8 flex justify-center">
            <Link
              href="/signup"
              className="inline-flex min-h-12 items-center justify-center rounded-lg bg-fp-green px-6 text-base font-semibold text-fp-on-green transition-colors hover:bg-fp-green-hover"
            >
              Get Started Free
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
