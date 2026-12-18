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

const LOGO_PATH =
  "M12 21V11M12 11C12 7 15 4 20 4C20 9 17 12 12 12M12 14C12 10 9 7 4 7C4 12 7 15 12 15";

export function BrandMarkSvg({ size, color }: { size: number; color: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <path
        d={LOGO_PATH}
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function createBrandOgImageResponse(): ImageResponse {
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
          width: "152px",
          height: "152px",
          borderRadius: "36px",
          backgroundColor: "#15803d",
          boxShadow: "0 20px 50px rgba(21, 128, 61, 0.22)",
        }}
      >
        <BrandMarkSvg size={96} color="#ffffff" />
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
          color: "#15803d",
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
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "#15803d",
        borderRadius: "36px",
      }}
    >
      <BrandMarkSvg size={116} color="#ffffff" />
    </div>,
    {
      ...APPLE_ICON_SIZE,
    },
  );
}
