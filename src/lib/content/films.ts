/**
 * Server-only: checks that a project's video files are there.
 *
 * Only the build may call this. Without the comments below, the build would
 * pack all videos into the server function of the route that calls it.
 */
import fs from "node:fs";
import path from "node:path";
import type { Project } from "@/data/types";
import { getAllProjects } from "./projects";
import { ContentValidationError } from "./validate";

/** What `npm run film` makes for each project (addresses: src/lib/films.ts). */
export const FILM_FILES = ["en", "ar"].flatMap((locale) => [
  `${locale}.mp4`,
  `${locale}-small.mp4`,
  `${locale}-tiny.mp4`,
  `${locale}-loop.mp4`,
]);

/** Stops the build with a readable message when a video is named but missing. */
export function assertFilms(
  projects: Project[] = getAllProjects(),
  publicDir = path.join(/*turbopackIgnore: true*/ process.cwd(), "public")
): void {
  for (const { slug, film } of projects) {
    if (!film) continue;
    const missing = FILM_FILES.map((name) => `/films/${slug}/${name}`).filter(
      (src) => !fs.existsSync(/*turbopackIgnore: true*/ path.join(/*turbopackIgnore: true*/ publicDir, src))
    );
    if (missing.length > 0) {
      throw new ContentValidationError(`content/projects/${slug}.json`, [
        ...missing.map((src) => `${src} is missing`),
        `make the files with "npm run film -- ${slug} <folder>"`,
      ]);
    }
  }
}
