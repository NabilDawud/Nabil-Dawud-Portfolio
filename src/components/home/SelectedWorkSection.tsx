"use client";

import React from "react";
import type { Project } from "@/data/types";
import { useLanguage } from "@/i18n";
import { localizePath } from "@/lib/navigation";
import { cn } from "@/lib/utils";
import { ProjectTile } from "../projects/ProjectTile";
import { Container } from "../ui/Container";
import { SectionHeading } from "../ui/SectionHeading";
import { TextLink } from "../ui/TextLink";

interface SelectedWorkSectionProps {
  /** Home projects in display order (see getHomeProjects). */
  projects: Project[];
}

/**
 * Widths of the two tiles in a row; the pattern repeats after three rows. The
 * first rows are halves, because a narrower tile would cut the words in a film.
 */
const ROWS = [
  ["lg:col-span-6", "lg:col-span-6"],
  ["lg:col-span-6", "lg:col-span-6"],
  ["lg:col-span-5", "lg:col-span-7"],
];

export function SelectedWorkSection({ projects }: SelectedWorkSectionProps) {
  const { t, locale } = useLanguage();
  const alone = projects.length % 2 === 1 ? projects.length - 1 : -1;

  return (
    <section id="selected-work" aria-labelledby="selected-work-heading" className="scroll-mt-20 pt-10 lg:pt-16">
      <Container>
        <div className="mb-7 flex flex-wrap items-baseline justify-between gap-x-8 gap-y-1.5 lg:mb-11">
          <SectionHeading
            id="selected-work-heading"
            className="text-[40px] leading-[1.2] tracking-[-0.035em] text-champagne-bright md:text-[68px] md:leading-[1.08]"
          >
            {t.projects.homeTitle}
          </SectionHeading>
          <p className="text-[17px] text-sand lg:text-[19px]">{t.projects.homeSubtitle}</p>
        </div>

        <div className="grid grid-cols-1 gap-x-9 gap-y-11 md:grid-cols-2 lg:grid-cols-12 lg:gap-y-[72px]">
          {projects.map((project, index) => (
            <ProjectTile
              key={project.id}
              project={project}
              size={index < 2 ? "large" : "medium"}
              className={cn(index === alone ? "md:col-span-2 lg:col-span-12" : ROWS[Math.floor(index / 2) % ROWS.length][index % 2])}
            />
          ))}
        </div>

        <div className="mt-8 lg:mt-11">
          <TextLink href={localizePath("/projects", locale)}>{t.projects.viewAll}</TextLink>
        </div>
      </Container>
    </section>
  );
}
