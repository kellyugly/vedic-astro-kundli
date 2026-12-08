import { shareImage } from "@/lib/share-image";

export const alt = "Vedic Astro: download the free Android app";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return shareImage("Get the Android app", "Tap to download Vedic Astro on your phone");
}
