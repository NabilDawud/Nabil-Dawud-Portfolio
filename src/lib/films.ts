/**
 * Project videos: which projects have one, where its files are, how long it is.
 *
 * Client-safe. The files are made by `npm run film` and checked during the
 * build by src/lib/content/films.ts.
 */
import type { FilmProject, Locale, Project } from "@/data/types";

/** `small` is for phones and slow connections, `loop` is the silent one on cards. */
export type FilmSize = "full" | "small" | "loop";

export function hasFilm(project: Project): project is FilmProject {
  return Boolean(project.film && project.cover);
}

export function filmUrl(project: Pick<FilmProject, "slug" | "film">, locale: Locale, size: FilmSize): string {
  const name = size === "full" ? locale : `${locale}-${size}`;
  return `/films/${project.slug}/${name}.mp4?v=${project.film.version}`;
}

/** 121 → "2:01" */
export function filmLength(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}
