import type { NextConfig } from "next";

const config: NextConfig = {
  output: "standalone",
  async rewrites() {
    const origin = process.env.API_INTERNAL_URL ??
      (process.env.NODE_ENV === "development" ? "http://localhost:8080" : undefined);
    return origin ? [{ source: "/api/:path*", destination: new URL("/api/:path*", origin).href }] : [];
  },
  async headers() {
    return [{
      source: "/booking/:token",
      headers: [
        { key: "Referrer-Policy", value: "no-referrer" },
        { key: "Cache-Control", value: "private, no-store" },
        { key: "X-Robots-Tag", value: "noindex, nofollow" },
      ],
    }];
  },
};

export default config;
