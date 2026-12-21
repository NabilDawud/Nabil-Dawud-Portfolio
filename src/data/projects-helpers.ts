/**
 * Pure, client-safe project helpers. They take the project list as an
 * argument; load it on the server with `@/lib/content/projects`.
 */
import { Project } from "./types";

export const ALLOWED_CATEGORIES = [
  "flagship",
  "backend-api",
  "fullstack",
  "academic",
] as const;

export type FilterCategory = (typeof ALLOWED_CATEGORIES)[number] | "all";

export function isValidCategory(category: unknown): category is FilterCategory {
  if (typeof category !== "string") return false;
  return (
    category === "all" ||
    (ALLOWED_CATEGORIES as readonly string[]).includes(category)
  );
}

export function isTeamProject(project: Project): boolean {
  return project.team;
}

export function filterProjectsByCategory(
  projects: Project[],
  category: string
): Project[] {
  if (!isValidCategory(category) || category === "all") {
    return projects;
  }
  return projects.filter((p) => p.category === category);
}

export function getCategoryCount(
  projects: Project[],
  category: FilterCategory
): number {
  if (category === "all") {
    return projects.length;
  }
  return projects.filter((p) => p.category === category).length;
}

export function getSafeBackUrl(fromParam: string | null): string {
  if (
    fromParam &&
    (ALLOWED_CATEGORIES as readonly string[]).includes(fromParam)
  ) {
    return `/projects?category=${fromParam}`;
  }
  return "/projects";
}
