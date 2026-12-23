"use client";

import React from "react";
import Link from "next/link";
import type { Project } from "@/data/types";
import { useLanguage } from "@/i18n";
import { localizePath } from "@/lib/navigation";
import { TextLink } from "../ui/TextLink";

interface CaseStudyNavProps {
  prevProject: Project | null;
  nextProject: Project | null;
  fromParam: string | null;
}

export function CaseStudyNav({ prevProject, nextProject, fromParam }: CaseStudyNavProps) {
  const { t, l, locale } = useLanguage();
  const query = fromParam && fromParam !== "all" ? `?from=${encodeURIComponent(fromParam)}` : "";
  const url = (slug: string) => localizePath(`/projects/${slug}${query}`, locale);

  return (
    <nav aria-label={t.projects.caseStudy.moreProjects} className="border-t border-champagne pt-8 lg:pt-12">
      {nextProject && (
        <Link href={url(nextProject.slug)} className="group block">
          <span className="block text-sand rtl:mb-3">{t.projects.nextProject}</span>
          <span className="mt-1 block font-display text-[40px] font-bold leading-[1.15] tracking-[-0.03em] text-balance text-champagne-bright transition-colors group-hover:text-lamplight lg:text-[72px] rtl:leading-[1.5] rtl:tracking-normal">
            {l(nextProject.title)}
          </span>
        </Link>
      )}
      <div className="mt-6 flex flex-wrap gap-x-8 gap-y-1">
        {prevProject && (
          <TextLink href={url(prevProject.slug)}>
            {t.projects.prevProject}: {l(prevProject.title)}
          </TextLink>
        )}
        <TextLink href={localizePath("/projects", locale)}>{t.projects.viewAll}</TextLink>
      </div>
    </nav>
  );
}
