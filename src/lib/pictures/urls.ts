import type { Locale } from "@/data/types";

/** Client-safe addresses of the pictures made at build time. */

/** Gold "night" version of a content picture (see src/lib/pictures/night.ts). */
export function nightUrl(src: string): string {
  return `/api/pictures/night${src}`;
}

/** The portrait drawn with words, or its shadow (see src/lib/pictures/portrait.ts). */
export function portraitUrl(variant: Locale | `${Locale}-phone` | "shadow"): string {
  return `/api/pictures/portrait/${variant}`;
}
