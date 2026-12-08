import { shareImage } from "@/lib/share-image";

export const alt = "Vedic Astro: numerology report";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return shareImage("Numerology", "Mulank, Bhagyank, name number and Lo Shu grid");
}
