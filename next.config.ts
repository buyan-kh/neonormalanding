import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  agentRules: false,
  async rewrites() {
    return [{ source: "/lab", destination: "/lab/index.html" }];
  },
  async redirects() {
    return [
      // Keep these pages available for editing while their public URLs are paused.
      { source: "/marketplace", destination: "/", permanent: false },
      { source: "/thesis", destination: "/", permanent: false },
      { source: "/newui/:path*", destination: "/:path*", permanent: true },
    ];
  },
};

export default nextConfig;
