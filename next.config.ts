import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  /* geo-tz reads offline timezone-boundary data from disk at runtime;
     make sure those files are traced into server output. */
  outputFileTracingIncludes: {
    "/api/timezone": ["./node_modules/geo-tz/data/**/*"],
    "/api/kundli": ["./node_modules/geo-tz/data/**/*"],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
