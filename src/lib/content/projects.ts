/**
 * Server-only loader for `content/projects/*.json`.
 *
 * Uses Node `fs`, so never import this (or `@/data/projects`) from a client
 * component: pass the projects down as props from a server page instead.
 */
import fs from "node:fs";
import path from "node:path";
import type { Project } from "@/data/types";
import { normalizeProject } from "./normalize";
import {
  ContentValidationError,
  validateProject,
  validateProjectSet,
} from "./validate";

export interface LoadOptions {
  /** Directory of project JSON files. Defaults to `<cwd>/content/projects`. */
  dir?: string;
  /** Include unpublished drafts (only the dashboard and tooling need these). */
  includeDrafts?: boolean;
}

const DEFAULT_DIR = path.join(process.cwd(), "content", "projects");

// Cache parsed files in production builds only, so dashboard edits show up
// on refresh during development.
const cache = new Map<string, Project[]>();

function readAll(dir: string): Project[] {
  const cached = cache.get(dir);
  if (cached) return cached;

  const files = fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".json"))
    .sort();

  const projects = files.map((name) => {
    const file = path.join("content", "projects", name);
    const raw: unknown = JSON.parse(fs.readFileSync(path.join(dir, name), "utf8"));
    const project = validateProject(normalizeProject(raw), file);
    const expected = name.replace(/\.json$/, "");
    if (project.slug !== expected) {
      throw new ContentValidationError(file, [
        `slug "${project.slug}" must match the filename "${expected}"`,
      ]);
    }
    return project;
  });

  validateProjectSet(projects);
  const sorted = projects.sort((a, b) => a.order - b.order || a.slug.localeCompare(b.slug));

  if (process.env.NODE_ENV === "production") cache.set(dir, sorted);
  return sorted;
}

export function loadProjects({ dir = DEFAULT_DIR, includeDrafts = false }: LoadOptions = {}): Project[] {
  const all = readAll(dir);
  return includeDrafts ? all : all.filter((p) => p.published);
}

/** Published projects in directory order. */
export function getAllProjects(opts: Omit<LoadOptions, "includeDrafts"> = {}): Project[] {
  return loadProjects(opts);
}

export function getProjectBySlug(
  slug: string,
  opts: Omit<LoadOptions, "includeDrafts"> = {}
): Project | undefined {
  return getAllProjects(opts).find((p) => p.slug === slug);
}

export function getAdjacentProjects(
  slug: string,
  opts: Omit<LoadOptions, "includeDrafts"> = {}
): { prev: Project; next: Project } | undefined {
  const projects = getAllProjects(opts);
  const index = projects.findIndex((p) => p.slug === slug);
  if (index === -1) return undefined;
  const total = projects.length;
  return {
    prev: projects[(index - 1 + total) % total],
    next: projects[(index + 1) % total],
  };
}

/** Published projects shown in the home "Selected Work" grid, by homeOrder. */
export function getHomeProjects(opts: Omit<LoadOptions, "includeDrafts"> = {}): Project[] {
  return getAllProjects(opts)
    .filter((p) => p.homeOrder !== null)
    .sort((a, b) => (a.homeOrder as number) - (b.homeOrder as number));
}
