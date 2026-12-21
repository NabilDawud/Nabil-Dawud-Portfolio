"use client";

import React from "react";
import { ArrowRight } from "lucide-react";
import { useLanguage } from "@/i18n";
import type { Project } from "@/data/types";
import { Badge } from "../ui/Badge";
import { Button } from "../ui/Button";
import { MagneticButton, AmbientSpotlight } from "../ui";
import { ProjectCard } from "./ProjectCard";
import { cn } from "@/lib/utils";

interface SelectedWorkSectionProps {
  /** Home projects in display order (see getHomeProjects). */
  projects: Project[];
}

// Bento layout by position: wide hero, narrow companion, then full-width rows.
const SLOT_SPANS = ["lg:col-span-8", "lg:col-span-4"];

export function SelectedWorkSection({ projects }: SelectedWorkSectionProps) {
  const { t, locale, isRTL } = useLanguage();


  return (
    <section
      id="selected-work"
      aria-labelledby="selected-work-heading"
      className="py-20 md:py-28 relative scroll-mt-24 border-t border-border-subtle/40 overflow-hidden"
    >
      {/* Living Aurora & Interactive Cyber-Grid Atmosphere */}
      <AmbientSpotlight variant="bento" />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="max-w-3xl space-y-4 mb-14 text-start">
          <Badge variant="champagne" size="sm">
            {t.projects.sectionBadge}
          </Badge>
          <h2
            id="selected-work-heading"
            className="font-display font-bold text-3xl sm:text-4xl lg:text-5xl text-ivory tracking-tight"
          >
            {t.projects.sectionTitle}
          </h2>
          <p className="text-base sm:text-lg text-sand font-normal leading-relaxed">
            {t.projects.sectionSubtitle}
          </p>
        </div>

        {/* 3 Featured Projects Bento Showcase Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {projects.map((project, index) => {
            const colSpan = SLOT_SPANS[index] ?? "lg:col-span-12";

            return (
              <div key={project.id} className={cn(colSpan, "h-full")}>
                <ProjectCard project={project} isHero={index === 0} />
              </div>
            );
          })}
        </div>

        {/* View All Projects CTA Banner */}
        <div className="mt-14 pt-10 border-t border-border-subtle/40 flex flex-col sm:flex-row items-center justify-between gap-6 text-center sm:text-start bg-graphite/30 rounded-2xl p-6 sm:p-8 border border-border-subtle/60">
          <div className="space-y-1">
            <h3 className="font-display font-semibold text-lg sm:text-xl text-ivory">
              {locale === "en"
                ? "Looking for full case studies and architecture documentation?"
                : "هل تبحث عن دراسات حالة متعمقة وتوثيق المعمارية البرمجية؟"}
            </h3>
            <p className="text-xs sm:text-sm text-sand">
              {locale === "en"
                ? "Explore the complete project catalog with category filters, database schemas, and API design specifications."
                : "استعرض فهرس المشاريع الكامل مع خيارات التصفية، مخططات قواعد البيانات، وتوثيق الواجهات البرمجية."}
            </p>
          </div>

          <MagneticButton>
            <Button href="/projects" variant="outline" size="md" className="shrink-0 gap-2">
              <span>{t.projects.viewAll}</span>
              <ArrowRight className={isRTL ? "w-4 h-4 rotate-180" : "w-4 h-4"} />
            </Button>
          </MagneticButton>
        </div>
      </div>
    </section>
  );
}
