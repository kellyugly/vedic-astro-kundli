import { shareImage } from "@/lib/share-image";

export const alt = "Vedic Astro: how we calculate";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return shareImage("How we calculate", "The method behind every result");
}
