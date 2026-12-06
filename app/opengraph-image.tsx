import { ImageResponse } from "next/og";

export const alt = "Vedic Astro: free kundli, Guna Milan, daily rashifal, numerology and tarot";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Latin letters only, so the image needs no extra fonts.
export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", padding: 80, background: "linear-gradient(135deg, #fff7ed, #fed7aa)", color: "#6d1f2b" }}>
        <div style={{ display: "flex", fontSize: 40, color: "#c2410c" }}>Vedic Astro</div>
        <div style={{ display: "flex", marginTop: 24, fontSize: 84, fontWeight: 700, lineHeight: 1.1 }}>Your stars, explained simply</div>
        <div style={{ display: "flex", marginTop: 32, fontSize: 34, color: "#57534e" }}>Kundli - Guna Milan - Rashifal - Numerology - Tarot</div>
        <div style={{ display: "flex", marginTop: 12, fontSize: 28, color: "#78716c" }}>English, Hindi, Marathi and Kannada</div>
      </div>
    ),
    size,
  );
}
