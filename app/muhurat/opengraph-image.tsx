import { shareImage } from "@/lib/share-image";

export const alt = "Vedic Astro: Muhurat finder";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return shareImage("Muhurat finder", "Wedding, house entry and vehicle dates");
}
