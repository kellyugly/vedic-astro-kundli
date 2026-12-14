import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  /* Guna Milan and Pandit checks are now tabs of Kundli Matching; old links still work. */
  async redirects() {
    return ["/guna-milan", "/pandit-checks"].map((source) => ({ source, destination: "/matching", permanent: false }));
  },
  partialPrefetching: true,
  /* The Android app offered for download from the site. */
  async headers() {
    return [{
      source: "/vedic-astro.apk",
      headers: [
        { key: "Content-Type", value: "application/vnd.android.package-archive" },
        { key: "Content-Disposition", value: "attachment; filename=vedic-astro.apk" },
      ],
    }];
  },
  /* geo-tz reads offline timezone-boundary data from disk at runtime;
     make sure those files are traced into server output. */
  outputFileTracingIncludes: {
    "/api/timezone": ["./node_modules/geo-tz/data/**/*"],
    "/api/rashifal": ["./ephe/**/*", "./node_modules/sweph/prebuilds/**/*"],
    "/api/muhurat": ["./ephe/**/*", "./node_modules/sweph/prebuilds/**/*"],
    "/api/varshphal": ["./ephe/**/*", "./node_modules/sweph/prebuilds/**/*"],
    "/api/day": ["./ephe/**/*", "./node_modules/sweph/prebuilds/**/*"],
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
