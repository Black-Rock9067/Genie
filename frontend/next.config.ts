import type { NextConfig } from "next";

// The API is a separate Python (FastAPI) service in /backend. We proxy /api/* to it so the
// browser stays same-origin (no CORS) and the Razorpay webhook URL is on your own domain.
const BACKEND_URL = process.env.BACKEND_URL || (process.env.NODE_ENV === "production" ? "" : "http://127.0.0.1:8000");

// Browser security headers for every page. Vercel already sends Strict-Transport-Security.
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  // AI generation can take longer than the proxy's 30 second default.
  experimental: { proxyTimeout: 180_000 },
  async rewrites() {
    if (!BACKEND_URL) return [];
    return [{ source: "/api/:path*", destination: `${BACKEND_URL.replace(/\/$/, "")}/api/:path*` }];
  },
};

export default nextConfig;
