import type { NextConfig } from "next";

/**
 * Security headers applied to every response.
 * - nosniff / DENY / strict referrer: standard hardening
 * - HSTS: enforced once served over HTTPS (Vercel always is)
 * - Permissions-Policy: none of these sensors are used by the site
 */
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-DNS-Prefetch-Control", value: "on" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), interest-cohort=()" },
];

const nextConfig: NextConfig = {
  // Surface type errors at build time instead of shipping them silently.
  typescript: {
    ignoreBuildErrors: false,
  },
  reactStrictMode: true,
  poweredByHeader: false,
  images: {
    // Allow next/image to optimize media uploaded to Vercel Blob and
    // preview deployments. Local /uploads/* (same-origin) needs no config.
    remotePatterns: [
      { protocol: "https", hostname: "*.public.blob.vercel-storage.com" },
      { protocol: "https", hostname: "*.vercel.app" },
    ],
    formats: ["image/avif", "image/webp"],
    // Uploads get random-hex filenames → a URL is never re-used with new
    // content, so the optimized variants can be cached for a month.
    // This keeps Vercel's image optimizer (and its invocation cost) idle
    // for repeat visitors.
    minimumCacheTTL: 60 * 60 * 24 * 31,
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
