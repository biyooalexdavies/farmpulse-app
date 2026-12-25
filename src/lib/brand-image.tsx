import fs from "node:fs";
import path from "node:path";
import { ImageResponse } from "next/og";
import { SITE_NAME } from "@/lib/seo";

export const OG_IMAGE_ALT = "FarmPulse — AI Crop Companion & Protected Farm Marketplace";
export const OG_IMAGE_SIZE = {
  width: 1200,
  height: 630,
};
export const APPLE_ICON_SIZE = {
  width: 180,
  height: 180,
};

let cachedLogoDataUri: string | null = null;
let cachedWhiteLogoDataUri: string | null = null;

function readLogoDataUri(filename: "logo.png" | "logo-white.png"): string {
  if (filename === "logo.png" && cachedLogoDataUri) return cachedLogoDataUri;
  if (filename === "logo-white.png" && cachedWhiteLogoDataUri) return cachedWhiteLogoDataUri;

  const filePath = path.join(process.cwd(), "public", filename);
  const dataUri = `data:image/png;base64,${fs.readFileSync(filePath).toString("base64")}`;

  if (filename === "logo.png") cachedLogoDataUri = dataUri;
  else cachedWhiteLogoDataUri = dataUri;
  return dataUri;
}

export function createBrandOgImageResponse(): ImageResponse {
  const logoSrc = readLogoDataUri("logo.png");
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        background: "linear-gradient(135deg, #f4faf6 0%, #ffffff 55%, #e6f4ea 100%)",
        padding: "64px",
        fontFamily: "system-ui, -apple-system, sans-serif",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          width: "160px",
          height: "160px",
          borderRadius: "36px",
          backgroundColor: "#ffffff",
          border: "2px solid #d7e6dc",
          boxShadow: "0 20px 50px rgba(35, 86, 43, 0.16)",
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={logoSrc} width={116} height={116} alt={SITE_NAME} />
      </div>
      <div
        style={{
          marginTop: "36px",
          fontSize: "76px",
          fontWeight: 800,
          letterSpacing: "-0.03em",
          color: "#111827",
          lineHeight: 1.05,
        }}
      >
        {SITE_NAME}
      </div>
      <div
        style={{
          marginTop: "20px",
          fontSize: "30px",
          fontWeight: 500,
          color: "#4b5563",
          textAlign: "center",
          maxWidth: "880px",
          lineHeight: 1.35,
        }}
      >
        AI Crop Companion & Protected Farm Marketplace
      </div>
      <div
        style={{
          marginTop: "32px",
          display: "flex",
          alignItems: "center",
          gap: "16px",
          padding: "12px 28px",
          borderRadius: "999px",
          backgroundColor: "#e6f4ea",
          border: "1px solid #d7e6dc",
          color: "#23562B",
          fontSize: "22px",
          fontWeight: 600,
        }}
      >
        Voice & Offline Crop Logs • Grounded Advice • Escrow Sales
      </div>
    </div>,
    {
      ...OG_IMAGE_SIZE,
    },
  );
}

export function createAppleIconResponse(): ImageResponse {
  const logoWhiteSrc = readLogoDataUri("logo-white.png");
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "#23562B",
        borderRadius: "36px",
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={logoWhiteSrc} width={126} height={126} alt={SITE_NAME} />
    </div>,
    {
      ...APPLE_ICON_SIZE,
    },
  );
}
