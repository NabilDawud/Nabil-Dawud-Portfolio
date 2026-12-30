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

/** Browser only: the visitor asked to save data, or the connection is slow. */
export function savesData(): boolean {
  const { connection } = navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } };
  return (
    Boolean(connection?.saveData) ||
    ["slow-2g", "2g", "3g"].includes(connection?.effectiveType ?? "") ||
    window.matchMedia("(prefers-reduced-data: reduce)").matches
  );
}

/**
 * Browser only: phones get the small file, whichever way they are held. A small
 * laptop screen with enlarged text is not a phone, so the screen alone won't do.
 */
export function filmSize(): FilmSize {
  const isPhone = window.matchMedia("(pointer: coarse)").matches && Math.min(screen.width, screen.height) < 700;
  return isPhone || savesData() ? "small" : "full";
}

/** 121 → "2:01" */
export function filmLength(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}
