import { shareImage } from "@/lib/share-image";

export const alt = "Vedic Astro: free kundli, Guna Milan, daily rashifal, numerology and tarot";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return shareImage("Your stars, explained simply", "Kundli - Guna Milan - Rashifal - Numerology - Tarot");
}
