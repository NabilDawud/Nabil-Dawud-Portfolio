import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Wrong addresses get src/app/global-not-found.tsx as finished HTML.
  experimental: { globalNotFound: true },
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
