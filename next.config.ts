import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // The PDF route runs a headless browser; keep it out of the bundle and ship the files it reads at run time.
  serverExternalPackages: ["@sparticuz/chromium", "puppeteer-core"],
  outputFileTracingIncludes: {
    "/api/technical-report-pdf": ["./components/report/technical-report.css", "./node_modules/@sparticuz/chromium/bin/**", "./public/lifewood-logo-color.png", "./node_modules/react-dom/**", "./node_modules/react/**", "./node_modules/scheduler/**"],
  },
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
