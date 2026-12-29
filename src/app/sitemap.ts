import type { MetadataRoute } from "next";
import { PRIVACY_DATE } from "@/data/privacy";
import { getAllProjects } from "@/lib/content/projects";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://nabil-dawud.vercel.app";

  const projects = getAllProjects();
  /** The day the texts of the about and contact pages last changed. */
  const textDate = "2026-12-23";
  /** Pages that list the projects are as new as the newest project. */
  const listDate = projects.map((project) => project.updatedAt).reduce((a, b) => (a > b ? a : b), textDate);

  const staticPages = [
    { path: "", date: listDate, priority: 1.0, changeFrequency: "monthly" as const },
    { path: "/about", date: textDate, priority: 0.8, changeFrequency: "monthly" as const },
    { path: "/projects", date: listDate, priority: 0.9, changeFrequency: "weekly" as const },
    { path: "/contact", date: textDate, priority: 0.7, changeFrequency: "yearly" as const },
    { path: "/privacy", date: PRIVACY_DATE, priority: 0.2, changeFrequency: "yearly" as const },
  ];

  const staticEntries: MetadataRoute.Sitemap = staticPages.map((page) => ({
    url: `${baseUrl}${page.path}`,
    lastModified: new Date(page.date),
    changeFrequency: page.changeFrequency,
    priority: page.priority,
    alternates: {
      languages: {
        en: `${baseUrl}${page.path}`,
        ar: `${baseUrl}/ar${page.path}`,
        "x-default": `${baseUrl}${page.path}`,
      },
    },
  }));

  const projectEntries: MetadataRoute.Sitemap = projects.map((project) => {
    const enUrl = `${baseUrl}/projects/${project.slug}`;
    const arUrl = `${baseUrl}/ar/projects/${project.slug}`;
    const modDate = new Date(project.updatedAt);

    return {
      url: enUrl,
      lastModified: modDate,
      changeFrequency: "monthly" as const,
      priority: 0.85,
      alternates: {
        languages: {
          en: enUrl,
          ar: arUrl,
          "x-default": enUrl,
        },
      },
    };
  });

  return [...staticEntries, ...projectEntries];
}
