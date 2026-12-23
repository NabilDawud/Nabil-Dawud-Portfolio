import type { Locale } from "@/data/types";

/** Client-safe addresses of the site's pictures. */

/**
 * Adds the version of the pictures (see version.ts), so browsers and the image
 * cache ask again after one is replaced. Next puts the value in at build time.
 */
export function versioned(src: string): string {
  const version = process.env.PICTURES_VERSION;
  return version ? `${src}?v=${version}` : src;
}

/** Gold "night" version of a content picture (see src/lib/pictures/night.ts). */
export function nightUrl(src: string): string {
  return `/api/pictures/night${src}`;
}

/** The portrait drawn with words, or its shadow (see src/lib/pictures/portrait.ts). */
export function portraitUrl(variant: Locale | `${Locale}-phone` | "shadow"): string {
  return `/api/pictures/portrait/${variant}`;
}

/** The picture of a project's shared link (see src/lib/pictures/share.ts). */
export function shareUrl(slug: string, locale: Locale): string {
  return versioned(`/api/pictures/share/${slug}-${locale}.jpg`);
}
