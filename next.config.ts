import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  async redirects() {
    return [
      // Keep old bookmarked/shared links working after /platform -> /project.
      { source: "/platform/:path*", destination: "/project/:path*", permanent: true },
    ];
  },
};

export default nextConfig;
