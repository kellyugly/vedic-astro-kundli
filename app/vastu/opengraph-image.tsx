import { shareImage } from "@/lib/share-image";

export const alt = "Vedic Astro: Vastu Shastra";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return shareImage("Vastu Shastra", "A simple guide for every room");
}
