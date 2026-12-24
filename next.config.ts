import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  agentRules: false,
  async headers() {
    const unlisted = ["/molecules/:path*", "/oldui2/:path*", "/lab/studies", "/lab/molecules.html"];
    return unlisted.map((source) => ({
      source,
      headers: [
        { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive, nosnippet" },
        { key: "Referrer-Policy", value: "no-referrer" },
      ],
    }));
  },
  async rewrites() {
    return [
      { source: "/oldui2", destination: "/oldui2/index.html" },
      { source: "/lab", destination: "/lab/index.html" },
      { source: "/", destination: "/molecules/index.html" },
      { source: "/molecules/lab", destination: "/molecules/lab/index.html" },
      { source: "/molecules/studies", destination: "/molecules/studies/index.html" },
    ];
  },
  async redirects() {
    return [
      { source: "/molecules", destination: "/", permanent: false },
      { source: "/molecules/index.html", destination: "/", permanent: false },
      // Keep these pages available for editing while their public URLs are paused.
      { source: "/marketplace", destination: "/", permanent: false },
      { source: "/thesis", destination: "/", permanent: false },
      { source: "/newui/:path*", destination: "/:path*", permanent: true },
    ];
  },
};

export default nextConfig;
