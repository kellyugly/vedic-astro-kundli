import { shareImage } from "@/lib/share-image";

export const alt = "Vedic Astro: tarot reading";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return shareImage("Tarot Reading", "Ask a question and draw your cards");
}
