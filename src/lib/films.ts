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

/** Safari and Firefox don't tell. */
const connection = () =>
  (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;

/** Browser only: the visitor asked to save data, or the connection is too slow for anything extra. */
export function savesData(): boolean {
  return (
    Boolean(connection()?.saveData) ||
    ["slow-2g", "2g"].includes(connection()?.effectiveType ?? "") ||
    window.matchMedia("(prefers-reduced-data: reduce)").matches
  );
}

/**
 * Browser only: phones get the small file, whichever way they are held, and so
 * do slow connections. A small laptop screen with enlarged text is not a phone,
 * so the screen alone won't do.
 */
export function filmSize(): FilmSize {
  const isPhone = window.matchMedia("(pointer: coarse)").matches && Math.min(screen.width, screen.height) < 700;
  return isPhone || savesData() || connection()?.effectiveType === "3g" ? "small" : "full";
}

/** Browser only: ends the download too, which goes on when a video is only paused or taken off the page. */
export function unload(video: HTMLVideoElement): void {
  video.removeAttribute("src");
  video.load();
}

/** 121 → "2:01" */
export function filmLength(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}
