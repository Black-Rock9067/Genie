import { ImageResponse } from "next/og";

export const alt = "Genie: turn any YouTube video into notes, a post and a chat";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", padding: 80, color: "white", background: "linear-gradient(135deg,#2a0f6b 0%,#4c1d95 50%,#6d3be8 100%)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 20, fontSize: 44, fontWeight: 700 }}>
          <div style={{ width: 64, height: 64, borderRadius: 18, background: "linear-gradient(135deg,#a78bfa,#6d3be8)", display: "flex", alignItems: "center", justifyContent: "center" }}><svg width="34" height="34" viewBox="0 0 24 24"><path d="M12 2l2.4 7.6L22 12l-7.6 2.4L12 22l-2.4-7.6L2 12l7.6-2.4z" fill="white"/></svg></div>
          Genie
        </div>
        <div style={{ marginTop: 40, fontSize: 76, fontWeight: 800, lineHeight: 1.05, letterSpacing: -2, maxWidth: 980 }}>Turn any YouTube video into notes, a post, and a chat.</div>
        <div style={{ marginTop: 32, fontSize: 30, color: "#ddd6fe" }}>Summary, study notes, LinkedIn post and chat</div>
      </div>
    ),
    size
  );
}
