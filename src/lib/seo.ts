import type { Metadata } from "next";

const DEFAULT_SITE_URL = "https://farmpulse.app";

function resolveSiteUrl(): string {
  const raw = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (!raw) return DEFAULT_SITE_URL;
  try {
    return new URL(raw).origin;
  } catch {
    return DEFAULT_SITE_URL;
  }
}

export const SITE_NAME = "FarmPulse";
export const DEFAULT_TITLE = "FarmPulse — AI Crop Companion & Protected Farm Marketplace";
export const DEFAULT_DESCRIPTION =
  "Mobile-first Progressive Web App helping smallholder farmers log crops offline or online, get grounded farming guidance, and sell harvests to verified buyers with escrow protection.";
export const SITE_URL = resolveSiteUrl();

export const SITE_KEYWORDS = [
  "FarmPulse",
  "smallholder farming app",
  "AI crop companion",
  "offline crop tracking PWA",
  "agronomy guidance",
  "voice crop logging",
  "crop disease photo diagnosis",
  "escrow farm marketplace",
  "farm-to-buyer produce marketplace",
  "agricultural logistics",
];

export const NO_INDEX_ROBOTS: Metadata["robots"] = {
  index: false,
  follow: false,
};

interface PageMetadataInput {
  title: string;
  description: string;
  path: string;
  noIndex?: boolean;
}

export function buildPageMetadata({
  title,
  description,
  path,
  noIndex = false,
}: PageMetadataInput): Metadata {
  return {
    title,
    description,
    alternates: {
      canonical: path,
    },
    robots: noIndex ? NO_INDEX_ROBOTS : undefined,
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      title: `${title} | ${SITE_NAME}`,
      description,
      url: path,
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} | ${SITE_NAME}`,
      description,
    },
  };
}

export function buildStructuredDataJson(): string {
  const graph = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        name: SITE_NAME,
        url: SITE_URL,
        logo: `${SITE_URL}/logo.svg`,
        description: DEFAULT_DESCRIPTION,
      },
      {
        "@type": "WebSite",
        name: SITE_NAME,
        url: SITE_URL,
        description: DEFAULT_DESCRIPTION,
        inLanguage: "en",
      },
      {
        "@type": "SoftwareApplication",
        name: SITE_NAME,
        applicationCategory: "BusinessApplication",
        operatingSystem: "Any (Progressive Web App)",
        url: SITE_URL,
        description: DEFAULT_DESCRIPTION,
        offers: {
          "@type": "Offer",
          price: "0",
          priceCurrency: "USD",
        },
      },
    ],
  };

  return JSON.stringify(graph);
}
