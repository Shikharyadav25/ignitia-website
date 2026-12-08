import type { NextConfig } from "next";

const pagesBasePath = process.env.PAGES_BASE_PATH;

const config: NextConfig = pagesBasePath !== undefined ? {
  output: "export",
  basePath: pagesBasePath,
  trailingSlash: true,
} : {
  output: "standalone",
  async rewrites() {
    if (process.env.NODE_ENV === "production") return [];
    return [{ source: "/api/:path*", destination: "http://localhost:8080/api/:path*" }];
  },
};

export default config;
