import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["@prisma/client", "bcryptjs", "ioredis", "ws"],
  experimental: {
    serverActions: {
      bodySizeLimit: "250mb",
    },
  },
  images: {
    unoptimized: true,
    remotePatterns: [{ protocol: "https", hostname: "cdn.discordapp.com" }],
  },
  outputFileTracingIncludes: {
    "/api/builds": ["./stub/**/*"],
  },
};

export default nextConfig;
