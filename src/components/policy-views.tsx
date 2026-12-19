import type { MarketingView } from "@/components/marketing-view-types";

interface PolicyViewProps {
  onSelectView: (view: MarketingView) => void;
}

interface PolicySection {
  heading: string;
  body: string;
}

function PolicyLayout({
  title,
  summary,
  sections,
  onSelectView,
}: {
  title: string;
  summary: string;
  sections: ReadonlyArray<PolicySection>;
  onSelectView: (view: MarketingView) => void;
}) {
  return (
    <section className="mx-auto w-full max-w-4xl px-4 py-10 sm:py-14">
      <h1 className="text-3xl font-bold tracking-tight text-fp-text sm:text-4xl">{title}</h1>
      <p className="mt-3 text-base leading-relaxed text-fp-text-muted">{summary}</p>
      <div className="mt-8 space-y-6">
        {sections.map((section) => (
          <article
            key={section.heading}
            className="rounded-xl border border-fp-border bg-fp-bg p-5"
          >
            <h2 className="text-lg font-bold text-fp-text">{section.heading}</h2>
            <p className="mt-2 text-sm leading-relaxed text-fp-text-muted">{section.body}</p>
          </article>
        ))}
      </div>
      <div className="mt-8">
        <button
          type="button"
          onClick={() => onSelectView("home")}
          className="inline-flex min-h-12 cursor-pointer items-center justify-center rounded-lg border border-fp-border bg-fp-bg px-5 text-sm font-semibold text-fp-text transition-colors hover:bg-fp-surface"
        >
          Back to Home
        </button>
      </div>
    </section>
  );
}

const PRIVACY_SECTIONS: ReadonlyArray<PolicySection> = [
  {
    heading: "Information We Collect",
    body: "We collect your phone number for SMS OTP sign-in, your name, state, LGA, active role (Farmer or Buyer), and the crop logs, photos, and order details you choose to save.",
  },
  {
    heading: "Voice Notes & Encryption",
    body: "Raw voice recordings are automatically deleted within 24 hours after processing. Traffic uses TLS encryption, and stored user records, transcripts, and verification references are protected at rest.",
  },
  {
    heading: "Payments & Data Control",
    body: "Card and bank payments run through a licensed payment partner—FarmPulse never stores raw card numbers or CVVs. You can request account deletion from your profile settings.",
  },
];

const TERMS_SECTIONS: ReadonlyArray<PolicySection> = [
  {
    heading: "Accounts & Roles",
    body: "You sign in with your mobile phone number and a 6-digit SMS code. One account can hold a Farmer Profile, a Buyer Profile, or both. Keep your phone and login codes secure.",
  },
  {
    heading: "Agronomy Advice & Safety Gate",
    body: "AI farming tips are grounded in verified agricultural manuals for field guidance only—never medical or veterinary care. Chemical handling steps require confirming you are 18 or older and following product label rules.",
  },
  {
    heading: "Marketplace Integrity",
    body: "Harvest listings must show accurate stock quantities, Grade tags, and at least one live in-app camera photo. Payouts require completed KYC verification (NIN, Voter's Card, or verified cooperative ID).",
  },
];

const REFUND_SECTIONS: ReadonlyArray<PolicySection> = [
  {
    heading: "Automatic Unconfirmed Order Refunds",
    body: "After a buyer funds an order in escrow, the farmer must confirm stock readiness within 6 hours (perishables) or 12 hours (dry crops). If unconfirmed in time, the order auto-cancels with a 100% refund.",
  },
  {
    heading: "Dispute Filing Windows",
    body: "If produce arrives damaged or short of the agreed quantity, either party may file a photo-backed dispute within 4 hours of arrival for high-perishables or 24 hours for dry and durable crops.",
  },
  {
    heading: "Escrow Release & Review",
    body: "Filing a dispute pauses escrow payout immediately. Our operations team reviews pickup and delivery evidence and issues a full refund, full payout, or split settlement within 48 hours.",
  },
];

export function PrivacyPolicyView({ onSelectView }: PolicyViewProps) {
  return (
    <PolicyLayout
      title="Privacy Policy"
      summary="Plain-English summary of how FarmPulse collects, protects, and deletes your account and farm data."
      sections={PRIVACY_SECTIONS}
      onSelectView={onSelectView}
    />
  );
}

export function TermsOfServiceView({ onSelectView }: PolicyViewProps) {
  return (
    <PolicyLayout
      title="Terms of Service"
      summary="Simple rules for using FarmPulse crop tracking, AI farming guidance, and the protected farm marketplace."
      sections={TERMS_SECTIONS}
      onSelectView={onSelectView}
    />
  );
}

export function RefundPolicyView({ onSelectView }: PolicyViewProps) {
  return (
    <PolicyLayout
      title="Refund Policy"
      summary="How escrow holds, stock confirmation timeouts, and split-window delivery disputes protect buyers and farmers."
      sections={REFUND_SECTIONS}
      onSelectView={onSelectView}
    />
  );
}
