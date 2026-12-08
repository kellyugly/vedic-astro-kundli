import { ImageResponse } from "next/og";

export const size = { width: 1200, height: 630 };

/** The picture shown when a page is shared on WhatsApp and elsewhere. Latin letters only, so no extra fonts are needed. */
export function shareImage(title: string, line: string) {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 72, background: "linear-gradient(135deg, #fff7ed, #fed7aa)", color: "#6d1f2b" }}>
        <div style={{ display: "flex", alignItems: "center" }}>
          <div style={{ width: 72, height: 72, borderRadius: 36, background: "linear-gradient(135deg, #fbbf24, #ea580c)", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <div style={{ width: 26, height: 26, background: "white", borderRadius: 4, transform: "rotate(45deg)" }} />
          </div>
          <div style={{ display: "flex", marginLeft: 20, fontSize: 40, fontWeight: 700 }}>Vedic Astro</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: 88, fontWeight: 700, lineHeight: 1.1 }}>{title}</div>
          <div style={{ display: "flex", marginTop: 24, fontSize: 36, color: "#57534e" }}>{line}</div>
        </div>
        <div style={{ display: "flex", fontSize: 30, color: "#c2410c" }}>Free - English, Hindi, Marathi and Kannada</div>
      </div>
    ),
    size,
  );
}
