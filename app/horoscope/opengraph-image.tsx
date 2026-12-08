import { shareImage } from "@/lib/share-image";

export const alt = "Vedic Astro: daily rashifal by Moon sign";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return shareImage("Daily Rashifal", "Today's reading for your Moon sign");
}
