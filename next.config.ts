import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  // Pin the workspace root so builds do not pick up lockfiles in parent folders.
  turbopack: { root: process.cwd() },
};

export default nextConfig;
