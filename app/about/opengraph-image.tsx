import { shareImage } from "@/lib/share-image";

export const alt = "Vedic Astro: about, accuracy and privacy";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return shareImage("About and accuracy", "How the calculations are made");
}
