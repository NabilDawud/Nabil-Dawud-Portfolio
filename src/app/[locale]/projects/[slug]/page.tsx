import React, { Suspense } from "react";
import type { Metadata } from "next";
import { personalBrand } from "@/data/personal";
import { hasFilm } from "@/lib/films";
import { filmData, projectShareImages, SITE_URL } from "@/lib/seo";
import { notFound } from "next/navigation";
import {
  getAllProjects,
  getProjectBySlug,
  getAdjacentProjects,
} from "@/lib/content/projects";
import { CaseStudyView, CaseStudyFromUrl } from "@/components/projects";
import { getProjectSignals } from "@/lib/github/signals";

// Re-render at most once a day so live GitHub/demo signals stay fresh.
export const revalidate = 86400;
// Projects are known at build time; any other name gets the 404 page.
export const dynamicParams = false;

interface PageProps {
  params: Promise<{ slug: string; locale: string }>;
}

export async function generateStaticParams() {
  const projects = getAllProjects();
  const locales = ["en", "ar"];

  return locales.flatMap((locale) =>
    projects.map((p) => ({
      locale,
      slug: p.slug,
    }))
  );
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug, locale } = await params;
  const project = getProjectBySlug(slug);

  if (!project) {
    return {
      title: locale === "ar" ? "المشروع غير موجود" : "Project Not Found",
    };
  }

  const isAr = locale === "ar";
  const projectTitle = isAr ? project.title.ar : project.title.en;
  const projectTagline = isAr ? project.tagline.ar : project.tagline.en;

  const enCanonical = `/projects/${project.slug}`;
  const arCanonical = `/ar/projects/${project.slug}`;
  const activeCanonical = isAr ? arCanonical : enCanonical;

  const caseStudyLabel = isAr ? "كيف بُني المشروع" : "Technical Case Study";

  return {
    title: `${projectTitle} — ${caseStudyLabel}`,
    description: projectTagline,
    alternates: {
      canonical: activeCanonical,
      languages: {
        en: enCanonical,
        ar: arCanonical,
        "x-default": enCanonical,
      },
    },
    openGraph: {
      title: `${projectTitle} — ${caseStudyLabel} | ${isAr ? personalBrand.name.ar : personalBrand.name.en}`,
      description: projectTagline,
      url: `${SITE_URL}${activeCanonical}`,
      type: "article",
      images: projectShareImages(project, isAr ? "ar" : "en"),
    },
  };
}

export default async function ProjectCaseStudyPage({ params }: PageProps) {
  const { slug, locale } = await params;
  const project = getProjectBySlug(slug);

  if (!project) {
    notFound();
  }

  const adjacent = getAdjacentProjects(slug) || { prev: null, next: null };
  const signals = await getProjectSignals(project);

  return (
    <main className="w-full flex-1">
      {hasFilm(project) && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(filmData(project, locale === "ar" ? "ar" : "en")).replace(/</g, "\\u003c"),
          }}
        />
      )}
      {/* The fallback is the full case study, so it is in the server HTML;
          the browser swaps in the version that reads ?from= for back links. */}
      <Suspense
        fallback={
          <CaseStudyView project={project} adjacent={adjacent} signals={signals} fromParam={null} />
        }
      >
        <CaseStudyFromUrl project={project} adjacent={adjacent} signals={signals} />
      </Suspense>
    </main>
  );
}
