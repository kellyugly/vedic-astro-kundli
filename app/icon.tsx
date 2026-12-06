import { ImageResponse } from "next/og";

export const size = { width: 64, height: 64 };
export const contentType = "image/png";

// Plain shapes only: no text, so nothing has to be downloaded to draw it.
export default function Icon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", borderRadius: 32, background: "linear-gradient(135deg, #fbbf24, #ea580c)" }}>
        <div style={{ width: 22, height: 22, background: "white", borderRadius: 4, transform: "rotate(45deg)" }} />
      </div>
    ),
    size,
  );
}
