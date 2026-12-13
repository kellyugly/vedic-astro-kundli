import { shareImage } from "@/lib/share-image";

export const alt = "Vedic Astro: Baby names";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return shareImage("Baby names", "Starting sounds from the birth star");
}
