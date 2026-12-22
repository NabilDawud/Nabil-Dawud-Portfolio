import React from "react";
import type { Metadata } from "next";
import { shareImages, siteText, SITE_URL } from "@/lib/seo";
import {
  HeroSection,
  SelectedWorkSection,
  TechnicalFocusSection,
  JourneyPreviewSection,
  ContactCtaSection,
} from "@/components/home";
import { getAllProjects, getHomeProjects } from "@/lib/content/projects";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const isAr = locale === "ar";

  const lang = isAr ? "ar" : "en";

  return {
    title: { absolute: siteText.title[lang] },
    description: siteText.description[lang],
    alternates: {
      canonical: isAr ? "/ar" : "/",
      languages: {
        en: "/",
        ar: "/ar",
        "x-default": "/",
      },
    },
    openGraph: {
      title: siteText.title[lang],
      description: siteText.description[lang],
      url: isAr ? `${SITE_URL}/ar` : SITE_URL,
      images: shareImages(lang),
    },
  };
}

export default function Home() {
  // Only what the focus list shows: names, not whole projects.
  const names = getAllProjects().map(({ slug, title }) => ({ slug, title }));

  return (
    <main className="flex w-full flex-1 flex-col">
      <HeroSection />
      <SelectedWorkSection projects={getHomeProjects()} />
      <TechnicalFocusSection projects={names} />
      <JourneyPreviewSection />
      <ContactCtaSection />
    </main>
  );
}
