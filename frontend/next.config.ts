import type { NextConfig } from "next";

const isProdBuild = process.env.NODE_ENV === "production";

// Fail a production build early instead of shipping a site whose API calls all 404,
// whose sign-in is broken, or whose legal pages show a placeholder contact address.
if (isProdBuild && process.env.SKIP_ENV_CHECK !== "1") {
  const required = [
    "BACKEND_URL",
    "NEXT_PUBLIC_SUPABASE_URL",
    "NEXT_PUBLIC_SUPABASE_ANON_KEY",
    "NEXT_PUBLIC_SITE_URL",
    "NEXT_PUBLIC_SUPPORT_EMAIL",
  ];
  const missing = required.filter((name) => !process.env[name]);
  if (missing.length) {
    throw new Error(
      `Missing environment variables for a production build: ${missing.join(", ")}. ` +
        "See frontend/.env.example (set SKIP_ENV_CHECK=1 to build anyway)."
    );
  }
}

// The API is a separate Python (FastAPI) service in /backend. We proxy /api/* to it so the
// browser stays same-origin (no CORS) and the Razorpay webhook URL is on your own domain.
const BACKEND_URL = process.env.BACKEND_URL || (isProdBuild ? "" : "http://127.0.0.1:8000");

const securityHeaders = [
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // AI generation can take longer than the proxy's 30 second default.
  experimental: { proxyTimeout: 180_000 },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  async rewrites() {
    if (!BACKEND_URL) return [];
    return [{ source: "/api/:path*", destination: `${BACKEND_URL.replace(/\/$/, "")}/api/:path*` }];
  },
};

export default nextConfig;
