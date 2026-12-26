import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The Playwright suite builds into its own folder (NEXT_DIST_DIR=.next-e2e,
  // see playwright.config.ts) so a test run never replaces the regular build.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  cacheComponents: true,
  partialPrefetching: true,
  // Case studies renamed to brand names (2026-12-26): old links keep working.
  async redirects() {
    return [
      { source: "/works/candlestick-expo-dark", destination: "/works/candlestick-night", permanent: true },
      { source: "/works/message-app-v2", destination: "/works/messages-blue", permanent: true },
      { source: "/works/messenger-v3", destination: "/works/messages-glass", permanent: true },
      { source: "/works/contacts-app-v1", destination: "/works/contacts-pine", permanent: true },
      { source: "/works/contacts-app-v2", destination: "/works/contacts-iris", permanent: true },
      { source: "/works/contacts-app-v3", destination: "/works/contacts-calm", permanent: true },
    ];
  },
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
