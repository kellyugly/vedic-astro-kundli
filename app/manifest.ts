import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Vedic Astro",
    short_name: "Vedic Astro",
    description: "Free kundli, Guna Milan, daily rashifal, numerology and tarot.",
    start_url: "/",
    display: "standalone",
    background_color: "#fffaf1",
    theme_color: "#6d1f2b",
  };
}
