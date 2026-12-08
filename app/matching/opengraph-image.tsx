import { shareImage } from "@/lib/share-image";

export const alt = "Vedic Astro: free kundli matching for marriage";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return shareImage("Kundli Matching", "36 Guna Milan, Manglik check and life together");
}
