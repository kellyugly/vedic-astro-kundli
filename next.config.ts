import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  /* geo-tz reads offline timezone-boundary data from disk at runtime;
     make sure those files are traced into server output. */
  outputFileTracingIncludes: {
    "/api/timezone": ["./node_modules/geo-tz/data/**/*"],
    "/api/kundli": ["./node_modules/geo-tz/data/**/*", "./ephe/**/*", "./node_modules/sweph/prebuilds/**/*"],
    "/api/match": ["./node_modules/geo-tz/data/**/*", "./ephe/**/*", "./node_modules/sweph/prebuilds/**/*"],
  },
  /* Swiss Ephemeris is a native module; load it from node_modules, don't bundle it. */
  serverExternalPackages: ["sweph"],
  /* geo-tz resolves its data dir relative to its own __dirname, which
     bundling rewrites; point it explicitly at node_modules (cwd = project
     root for `next dev` / `next start` / standalone server). An explicit
     GEO_TZ_DATA_PATH always wins. */
  env: {
    GEO_TZ_DATA_PATH: process.env.GEO_TZ_DATA_PATH ?? "node_modules/geo-tz/data",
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
