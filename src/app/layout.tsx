import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "FarmPulse — AI Crop Companion & Protected Farm Marketplace",
  description:
    "Mobile-first Progressive Web App helping smallholder farmers log crops, get grounded farming guidance, and sell harvests with escrow protection.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#15803d",
};

interface RootLayoutProps {
  children: ReactNode;
}

export default function RootLayout({ children }: RootLayoutProps) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-fp-bg text-fp-text antialiased">{children}</body>
    </html>
  );
}
