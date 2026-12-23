import type { Locale } from "@/data/types";

/**
 * The font files each language needs for its first paint. The rules that use
 * them are in src/app/fonts.css; the build gives both the same address, so a
 * preloaded file is never downloaded twice.
 *
 * next/font can't do this: it preloads the files of both languages on every page.
 */
export const localeFonts: Record<Locale, string[]> = {
  en: [
    new URL("../assets/fonts/plus-jakarta-sans-latin.woff2", import.meta.url).href,
    new URL("../assets/fonts/geist-latin.woff2", import.meta.url).href,
  ],
  ar: [
    new URL("../assets/fonts/alexandria-arabic.woff2", import.meta.url).href,
    new URL("../assets/fonts/ibm-plex-sans-arabic-arabic-400.woff2", import.meta.url).href,
    new URL("../assets/fonts/ibm-plex-sans-arabic-arabic-600.woff2", import.meta.url).href,
  ],
};

const FACES: Record<Locale, { fonts: string[]; letter: string }> = {
  en: { fonts: ['700 1em "Plus Jakarta Sans"', '400 1em "Geist"'], letter: "a" },
  ar: {
    fonts: ['700 1em "Alexandria"', '400 1em "IBM Plex Sans Arabic"', '600 1em "IBM Plex Sans Arabic"'],
    letter: "ا",
  },
};

/** Browser only: gets a language's fonts before the page switches to it. Never fails. */
export async function loadFonts(locale: Locale): Promise<void> {
  const { fonts, letter } = FACES[locale];
  await Promise.allSettled(fonts.map((font) => document.fonts.load(font, letter)));
}
