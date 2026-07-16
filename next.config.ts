import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Papers can be large; allow bigger PDF uploads through server actions/routes.
  experimental: {
    serverActions: { bodySizeLimit: "32mb" },
  },
};

export default nextConfig;
