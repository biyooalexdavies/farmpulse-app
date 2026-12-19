export type MarketingView =
  "home" | "pricing" | "testimonials" | "about" | "faq" | "privacy" | "terms" | "refund";

export const MARKETING_NAV_ITEMS: ReadonlyArray<{ view: MarketingView; label: string }> = [
  { view: "home", label: "Home" },
  { view: "pricing", label: "Pricing" },
  { view: "testimonials", label: "Testimonials" },
  { view: "about", label: "About" },
  { view: "faq", label: "FAQ" },
];

export const POLICY_NAV_ITEMS: ReadonlyArray<{ view: MarketingView; label: string }> = [
  { view: "privacy", label: "Privacy Policy" },
  { view: "terms", label: "Terms of Service" },
  { view: "refund", label: "Refund Policy" },
];

export const MARKETING_VIEW_TITLES: Record<MarketingView, string> = {
  home: "FarmPulse — AI Crop Companion & Protected Farm Marketplace",
  pricing: "Pricing | FarmPulse",
  testimonials: "Testimonials | FarmPulse",
  about: "About | FarmPulse",
  faq: "FAQ | FarmPulse",
  privacy: "Privacy Policy | FarmPulse",
  terms: "Terms of Service | FarmPulse",
  refund: "Refund Policy | FarmPulse",
};
