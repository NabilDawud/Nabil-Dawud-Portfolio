"use client";

import React from "react";
import { useSearchParams } from "next/navigation";
import { isValidCategory, type FilterCategory } from "@/data/projects-helpers";
import { ProjectsDirectoryView, type ProjectsDirectoryViewProps } from "./ProjectsDirectoryView";

/**
 * Reads ?category= (the URL is the single source of truth for the filter) and
 * renders the pure view. Must sit inside <Suspense>; the page passes
 * <ProjectsDirectoryView activeCategory="all" /> as the fallback so the
 * server HTML contains the full directory.
 */
export function ProjectsDirectoryContent(props: Omit<ProjectsDirectoryViewProps, "activeCategory">) {
  const searchParams = useSearchParams();
  const raw = searchParams ? searchParams.get("category") : null;
  const activeCategory: FilterCategory = isValidCategory(raw) ? raw : "all";
  return <ProjectsDirectoryView {...props} activeCategory={activeCategory} />;
}
