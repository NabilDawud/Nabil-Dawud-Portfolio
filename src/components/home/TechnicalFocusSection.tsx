"use client";

import React from "react";
import { focusAreas, projectsForArea } from "@/data/focus";
import { aiWorkflowTools, skillGroups } from "@/data/skills";
import type { Localized } from "@/data/types";
import { useLanguage } from "@/i18n";
import { Container } from "../ui/Container";
import { SectionHeading } from "../ui/SectionHeading";

interface TechnicalFocusSectionProps {
  /** Published projects, to name the ones that prove each area. */
  projects: { slug: string; title: Localized }[];
}

export function TechnicalFocusSection({ projects }: TechnicalFocusSectionProps) {
  const { t, l, locale } = useLanguage();
  const slugs = projects.map((project) => project.slug);
  const names = new Map(projects.map((project) => [project.slug, l(project.title)]));

  return (
    <section id="focus" aria-labelledby="focus-heading" className="scroll-mt-24 pt-[88px] lg:pt-36">
      <Container>
        <SectionHeading id="focus-heading" className="mb-8 lg:mb-14">
          {t.focus.homeTitle}
        </SectionHeading>
        <ul className="grid grid-cols-1 gap-x-12 gap-y-9 md:grid-cols-2 lg:grid-cols-3 lg:gap-y-14">
          {focusAreas.map((area) => {
            const proof = area.tools
              ? aiWorkflowTools.map((tool) => tool.name)
              : projectsForArea(area, skillGroups, slugs).map((slug) => names.get(slug) as string);
            return (
              <li key={area.id}>
                <h3 className="font-display text-xl font-semibold leading-[1.4] text-balance text-ivory lg:text-[21px]">
                  {l(area.title)}
                </h3>
                <p className="mt-2 leading-[1.7] text-sand">{l(area.description)}</p>
                {proof.length > 0 && (
                  <p className="mt-2 leading-[1.6] text-champagne-bright">
                    {proof.map((name, i) => (
                      <React.Fragment key={name}>
                        {i > 0 && (locale === "ar" ? "، " : ", ")}
                        <bdi>{name}</bdi>
                      </React.Fragment>
                    ))}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      </Container>
    </section>
  );
}
