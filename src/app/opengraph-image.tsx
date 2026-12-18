import { createBrandOgImageResponse } from "@/lib/brand-image";

export const alt = "FarmPulse — AI Crop Companion & Protected Farm Marketplace";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function OpenGraphImage() {
  return createBrandOgImageResponse();
}
