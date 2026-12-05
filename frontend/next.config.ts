import type { NextConfig } from "next";

// The API is a separate Python (FastAPI) service in /backend. We proxy /api/* to it so the
// browser stays same-origin (no CORS) and the Razorpay webhook URL is on your own domain.
const BACKEND_URL = process.env.BACKEND_URL ?? (process.env.NODE_ENV === "production" ? "" : "http://127.0.0.1:8000");

const nextConfig: NextConfig = {
  async rewrites() {
    if (!BACKEND_URL) return [];
    return [{ source: "/api/:path*", destination: `${BACKEND_URL.replace(/\/$/, "")}/api/:path*` }];
  },
};

export default nextConfig;
