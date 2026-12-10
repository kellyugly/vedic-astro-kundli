import { shareImage } from "@/lib/share-image";

export const alt = "Vedic Astro: monthly and yearly rashifal";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return shareImage("Monthly and yearly rashifal", "Your whole month and year, by Moon sign");
}
