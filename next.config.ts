import type { NextConfig } from "next";
import { picturesVersion } from "./src/lib/pictures/version";
import { securityHeaders } from "./src/lib/security-headers";

const pictures = picturesVersion();

const nextConfig: NextConfig = {
  headers: async () => securityHeaders(),
  // Wrong addresses get src/app/global-not-found.tsx as finished HTML.
  experimental: { globalNotFound: true },
  // Every picture has this version in its address, and only that address is
  // served, so nobody can fill the image cache with made-up ones. A replaced
  // picture gets a new address, so the old ones can stay cached for a month.
  env: { PICTURES_VERSION: pictures },
  images: {
    localPatterns: ["/assets/**", "/api/pictures/**"].map((pathname) => ({ pathname, search: `?v=${pictures}` })),
    minimumCacheTTL: 60 * 60 * 24 * 31,
  },
  // Project content is read with fs at render time; ship it with every route.
  outputFileTracingIncludes: {
    "/*": ["./content/**/*"],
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
