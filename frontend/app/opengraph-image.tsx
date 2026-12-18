import { ImageResponse } from "next/og";

export const alt = "Genie: turn any YouTube video into notes, a post and a chat";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// The picture shown when a Genie link is shared on WhatsApp, LinkedIn, X and similar.
export default function Image() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", padding: 80, color: "white", background: "linear-gradient(135deg,#2a0f6b 0%,#4c1d95 50%,#7c3aed 100%)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 20, fontSize: 44, fontWeight: 700 }}>
          <svg width="64" height="64" viewBox="0 0 32 32">
            <path d="M13 3c.9 6.2 3.8 9.1 10 10-6.2.9-9.1 3.8-10 10-.9-6.2-3.8-9.1-10-10 6.2-.9 9.1-3.8 10-10z" fill="white" />
            <path d="M24.5 19c.4 2.7 1.6 3.9 4.3 4.3-2.7.4-3.9 1.6-4.3 4.3-.4-2.7-1.6-3.9-4.3-4.3 2.7-.4 3.9-1.6 4.3-4.3z" fill="white" opacity="0.75" />
          </svg>
          Genie
        </div>
        <div style={{ marginTop: 40, fontSize: 76, fontWeight: 800, lineHeight: 1.05, letterSpacing: -2, maxWidth: 980 }}>Turn any YouTube video into notes, a post, and a chat.</div>
        <div style={{ marginTop: 32, fontSize: 30, color: "#ddd6fe" }}>Summary, study notes, LinkedIn post and chat</div>
      </div>
    ),
    size
  );
}
