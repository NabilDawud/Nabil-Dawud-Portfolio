import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://nabil-dawud.vercel.app";
  return {
    rules: [
      {
        userAgent: "*",
        // Sites that show a shared link must be able to load its picture.
        allow: ["/", "/api/pictures/"],
        disallow: ["/api/", "/keystatic"],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
