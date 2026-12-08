import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  async headers() {
    // Images in public/ are otherwise re-checked on every visit.
    const cache = [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }];
    return ["/lifeciteai-logo.webp", "/login-bg.webp", "/lifewood-wordmark.svg", "/lifewood-logo.svg", "/favicon-32.png", "/favicon-192.png", "/apple-touch-icon.png"]
      .map((source) => ({ source, headers: cache }));
  },
  async redirects() {
    return [
      // Keep old bookmarked/shared links working after /platform -> /project.
      { source: "/platform/:path*", destination: "/project/:path*", permanent: true },
    ];
  },
};

export default nextConfig;
