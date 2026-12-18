export type MarketingView = "home" | "pricing" | "testimonials" | "about" | "faq";

export const MARKETING_NAV_ITEMS: ReadonlyArray<{ view: MarketingView; label: string }> = [
  { view: "home", label: "Home" },
  { view: "pricing", label: "Pricing" },
  { view: "testimonials", label: "Testimonials" },
  { view: "about", label: "About" },
  { view: "faq", label: "FAQ" },
];

export const MARKETING_VIEW_TITLES: Record<MarketingView, string> = {
  home: "FarmPulse — AI Crop Companion & Protected Farm Marketplace",
  pricing: "Pricing | FarmPulse",
  testimonials: "Testimonials | FarmPulse",
  about: "About | FarmPulse",
  faq: "FAQ | FarmPulse",
};
