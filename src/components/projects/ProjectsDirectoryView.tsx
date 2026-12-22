"use client";

import React from "react";
import {
  ALLOWED_CATEGORIES,
  FilterCategory,
  filterProjectsByCategory,
  getCategoryCount,
  getSafeBackUrl,
} from "@/data/projects-helpers";
import type { Project } from "@/data/types";
import type { ProjectSignals } from "@/lib/github/signals";
import { useLanguage } from "@/i18n";
import { localizePath } from "@/lib/navigation";
import { cn } from "@/lib/utils";
import { PageHeader } from "../layout/PageHeader";
import { Button } from "../ui/Button";
import { Container } from "../ui/Container";
import { ProjectTile } from "./ProjectTile";

export interface ProjectsDirectoryViewProps {
  projects: Project[];
  /** Live signals keyed by slug (optional; missing entries render nothing). */
  signals?: Record<string, ProjectSignals>;
  /** Category from the URL (see ProjectsDirectoryContent); "all" when server-rendering. */
  activeCategory: FilterCategory;
}

/**
 * Pure directory view: no URL access, so it renders on the server (used as
 * the Suspense fallback with "all") and in the browser via ProjectsDirectoryContent.
 */
export function ProjectsDirectoryView({ projects, signals, activeCategory }: ProjectsDirectoryViewProps) {
  const { t, locale } = useLanguage();

  const categories: FilterCategory[] = ["all", ...ALLOWED_CATEGORIES];

  const handleFilterChange = (category: FilterCategory) => {
    const nextUrl = localizePath(getSafeBackUrl(category), locale);
    if (typeof window !== "undefined" && window.history) {
      window.history.pushState(null, "", nextUrl);
    }
  };

  const filteredProjects = filterProjectsByCategory(projects, activeCategory);

  const getLabel = (cat: FilterCategory) => {
    switch (cat) {
      case "all":
        return t.projects.filters.all;
      case "flagship":
        return t.projects.filters.flagship;
      case "backend-api":
        return t.projects.filters.backend;
      case "fullstack":
        return t.projects.filters.fullstack;
      case "academic":
        return t.projects.filters.academic;
    }
  };

  return (
    <>
      <PageHeader title={t.projects.homeTitle} subtitle={t.projects.directorySubtitle} short>
          <div role="group" aria-label={t.projects.filterLabel} className="mt-8 flex flex-wrap gap-2.5 lg:mt-11">
            {categories
              .filter((cat) => cat === "all" || getCategoryCount(projects, cat) > 0)
              .map((cat) => {
                const selected = activeCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => handleFilterChange(cat)}
                    className={cn(
                      "min-h-11 cursor-pointer rounded-xl border px-4 text-[15px] font-semibold transition-colors",
                      selected
                        ? "border-champagne bg-champagne text-obsidian"
                        : "border-edge bg-obsidian/60 text-ivory hover:border-champagne hover:text-champagne-bright"
                    )}
                  >
                    {getLabel(cat)}{" "}
                    <span className={cn("ms-1 font-normal", selected ? "text-obsidian" : "text-sand")}>
                      {getCategoryCount(projects, cat)}
                    </span>
                  </button>
                );
              })}
          </div>
      </PageHeader>

      <Container className="pb-24 pt-4 lg:pb-36">
        {filteredProjects.length > 0 ? (
          <div className="grid grid-cols-1 gap-x-9 gap-y-11 md:grid-cols-2 lg:gap-y-[72px]">
            {filteredProjects.map((project) => (
              <ProjectTile
                key={project.id}
                project={project}
                as="h2"
                signals={signals?.[project.slug]}
                fromFilter={activeCategory}
              />
            ))}
          </div>
        ) : (
          <div className="py-10">
            <p className="mb-5 text-lg text-ivory">{t.projects.noProjectsFound}</p>
            <Button onClick={() => handleFilterChange("all")} variant="primary" size="lg">
              {t.projects.showAll}
            </Button>
          </div>
        )}
      </Container>
    </>
  );
}
