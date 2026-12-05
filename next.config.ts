import type { NextConfig } from "next";

// The API is a Python (FastAPI) app in /api. On Vercel, vercel.json routes /api/* to it.
// In local dev, proxy /api/* to uvicorn (run: npm run dev:api).
const API_DEV_ORIGIN = process.env.API_DEV_ORIGIN ?? "http://127.0.0.1:8000";

const nextConfig: NextConfig = {
  async rewrites() {
    if (process.env.NODE_ENV !== "development") return [];
    return [{ source: "/api/:path*", destination: `${API_DEV_ORIGIN}/api/:path*` }];
  },
};

export default nextConfig;
