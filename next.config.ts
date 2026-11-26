import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The Playwright suite builds into its own folder (NEXT_DIST_DIR=.next-e2e,
  // see playwright.config.ts) so a test run never replaces the regular build.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    root: __dirname,
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
