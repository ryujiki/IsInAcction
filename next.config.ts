import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false,
  agentRules: false,
  async redirects() {
    return [{ source: "/departments/purchase", destination: "/departments/purchasing", permanent: true }];
  },
};

export default nextConfig;
