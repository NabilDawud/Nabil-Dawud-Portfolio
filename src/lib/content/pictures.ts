/**
 * Server-only: the pictures named in the content, and checks on the files.
 *
 * Validation of the JSON itself (validate.ts) also runs in the browser, so it
 * can't look at files. This does, at build time and in the tests.
 */
import fs from "node:fs";
import path from "node:path";
import { certifications } from "@/data/certifications";
import { education } from "@/data/education";
import { profile } from "@/data/profile";
import { getAllProjects } from "./projects";
import { ContentValidationError } from "./validate";

export const MAX_PICTURE_BYTES = 4 * 1024 * 1024;
const PICTURE_TYPES = [".png", ".jpg", ".jpeg", ".webp", ".avif"];
// The comments below stop the build from bundling the whole project, or all of
// public with its videos, with the routes that import this file: they only read
// pictures during the build.
const PUBLIC_DIR = path.join(/*turbopackIgnore: true*/ process.cwd(), "public");

export interface ContentPicture {
  /** Content file that names the picture, for error messages. */
  owner: string;
  /** Address on the site, e.g. /assets/projects/orbit/cover/image.webp */
  src: string;
}

/** Pictures of published projects: the ones that get a gold version. */
export function listProjectPictures(): ContentPicture[] {
  return getAllProjects().flatMap((p) => {
    const owner = `content/projects/${p.slug}.json`;
    return [p.cover?.image, p.cover?.imageAr, p.phone?.image, p.phone?.imageAr]
      .filter((src): src is string => src !== undefined)
      .map((src) => ({ owner, src }));
  });
}

export function listPictures(): ContentPicture[] {
  return [
    { owner: "content/profile.json", src: profile.portrait.image },
    ...certifications
      .flatMap((c) => [c.image, ...(c.parts ?? []).map((part) => part.image)])
      .filter((src): src is string => src !== undefined)
      .map((src) => ({ owner: "content/certifications.json", src })),
    ...[education.document.en, education.document.ar, education.tawjihiHighlight?.document]
      .filter((src): src is string => src !== undefined)
      .map((src) => ({ owner: "src/data/education.ts", src })),
    ...listProjectPictures(),
  ];
}

/** Problems with one picture file; empty when it is fine. */
export function checkPicture(src: string, publicDir = PUBLIC_DIR): string[] {
  const root = path.join(publicDir, "assets");
  const file = path.join(/*turbopackIgnore: true*/ publicDir, src);
  if (!file.startsWith(root + path.sep)) return [`${src} must be inside /assets`];
  if (!PICTURE_TYPES.includes(path.extname(file).toLowerCase())) {
    return [`${src} must be a PNG, JPG, WebP or AVIF`];
  }
  if (!fs.existsSync(/*turbopackIgnore: true*/ file)) return [`${src} does not exist`];
  if (fs.statSync(/*turbopackIgnore: true*/ file).size > MAX_PICTURE_BYTES) {
    return [`${src} is larger than 4 MB; save a smaller copy and upload it again`];
  }
  return [];
}

/** Stops the build with a readable message when an uploaded picture is unusable. */
export function assertPictures(pictures: ContentPicture[]): void {
  for (const { owner, src } of pictures) {
    const issues = checkPicture(src);
    if (issues.length > 0) throw new ContentValidationError(owner, issues);
  }
}

export function readPicture(src: string): Buffer {
  return fs.readFileSync(/*turbopackIgnore: true*/ path.join(/*turbopackIgnore: true*/ PUBLIC_DIR, src));
}
