/**
 * Server-only: text as SVG shapes, in the site's own fonts.
 *
 * The server that builds the site has no fonts installed, so letters are drawn
 * from the files in src/assets/fonts. Arabic letters are joined, and Latin
 * words inside an Arabic line keep their own order.
 */
import fs from "node:fs";
import path from "node:path";
import { create, type Font } from "fontkit";
import type { Locale } from "@/data/types";

const FONTS = path.join(process.cwd(), "src", "assets", "fonts");

interface Face {
  /** The first file that has every letter of a word draws it. */
  files: string[];
  weight?: number;
  /** Extra room between Latin letters, in parts of the font size. */
  tracking?: number;
}

const FACES: Record<"display" | "text", Record<Locale, Face>> = {
  display: {
    en: {
      files: ["plus-jakarta-sans-latin", "plus-jakarta-sans-latin-ext", "alexandria-arabic"],
      weight: 700,
      tracking: -0.035,
    },
    ar: { files: ["alexandria-arabic", "alexandria-latin", "alexandria-latin-ext"], weight: 700 },
  },
  text: {
    en: { files: ["geist-latin", "geist-latin-ext", "ibm-plex-sans-arabic-arabic-400"], weight: 400 },
    ar: { files: ["ibm-plex-sans-arabic-arabic-400", "ibm-plex-sans-arabic-latin-400", "ibm-plex-sans-arabic-latin-ext-400"] },
  },
};

const opened = new Map<string, Font>();

function font(file: string, weight?: number): Font {
  const key = `${file}@${weight}`;
  let found = opened.get(key);
  if (!found) {
    const whole = create(fs.readFileSync(/*turbopackIgnore: true*/ path.join(/*turbopackIgnore: true*/ FONTS, `${file}.woff2`))) as Font;
    found = weight && whole.variationAxes.wght ? whole.getVariation({ wght: weight }) : whole;
    opened.set(key, found);
  }
  return found;
}

export interface Piece {
  text: string;
  rtl: boolean;
  /** A space comes before it. */
  spaced: boolean;
}

const ARABIC = "\\u0600-\\u06FF\\u0750-\\u077F\\uFB50-\\uFDFF\\uFE70-\\uFEFF";
const PARTS = new RegExp(`[${ARABIC}]+|[^${ARABIC}]+`, "g");

/** Cuts a line into parts of one script. Signs without letters follow the line. */
export function pieces(line: string, rtl: boolean): Piece[] {
  return line
    .split(/\s+/)
    .filter(Boolean)
    .flatMap((word) =>
      [...word.matchAll(PARTS)].map(([text], i) => ({
        text,
        rtl: new RegExp(`[${ARABIC}]`).test(text) || (rtl && !/[\p{L}\p{N}]/u.test(text)),
        spaced: i === 0,
      }))
    );
}

/** The parts of a line from left to right, each with the space on its left side. */
export function visualOrder(line: Piece[], rtl: boolean): { text: string; gap: boolean }[] {
  const groups: Piece[][] = [];
  for (const piece of line) {
    const last = groups.at(-1);
    if (last && last[0].rtl === piece.rtl) last.push(piece);
    else groups.push([piece]);
  }
  /** The space between two neighbours belongs to the one read later. */
  const place = <T,>(items: T[], reversed: boolean, spaced: (item: T) => boolean) => {
    const order = reversed ? items.toReversed() : items;
    return order.map((item, i) => ({ item, gap: i > 0 && spaced(reversed ? order[i - 1] : item) }));
  };
  return place(groups, rtl, (group) => group[0].spaced).flatMap(({ item: group, gap }) =>
    place(group, group[0].rtl, (piece) => piece.spaced).map(({ item, gap: inner }, i) => ({
      text: item.text,
      gap: i === 0 ? gap : inner,
    }))
  );
}

interface Line {
  /** One SVG path; the line starts at 0, its letters stand on y = 0. */
  shape: string;
  width: number;
}

export function drawLine(text: string, locale: Locale, style: keyof typeof FACES, size: number): Line {
  const { files, weight, tracking = 0 } = FACES[style][locale];
  const rtl = locale === "ar";
  let x = 0;
  let shape = "";
  for (const { text: word, gap } of visualOrder(pieces(text, rtl), rtl)) {
    const file = files.find((f) => [...word].every((c) => font(f).hasGlyphForCodePoint(c.codePointAt(0) as number)));
    const face = font(file ?? files[0], weight);
    const scale = size / face.unitsPerEm;
    if (gap) x += size * (0.25 + tracking);
    const run = face.layout(word);
    run.glyphs.forEach((glyph, i) => {
      const at = run.positions[i];
      shape += glyph.path.scale(scale, -scale).translate(x + at.xOffset * scale, -at.yOffset * scale).toSVG();
      x += at.xAdvance * scale + (run.direction === "ltr" ? tracking * size : 0);
    });
  }
  return { shape, width: x };
}

/** Breaks a text into lines no wider than `width`; null when one word is too long. */
function wrap(text: string, locale: Locale, size: number, width: number): Line[] | null {
  const lines: string[] = [];
  for (const word of text.split(/\s+/).filter(Boolean)) {
    if (drawLine(word, locale, "display", size).width > width) return null;
    const longer = lines.length > 0 ? `${lines.at(-1)} ${word}` : word;
    if (lines.length > 0 && drawLine(longer, locale, "display", size).width <= width) lines[lines.length - 1] = longer;
    else lines.push(word);
  }
  return lines.map((line) => drawLine(line, locale, "display", size));
}

/** The largest title, from `max` down, that fits the box in at most three lines. */
export function fitTitle(text: string, locale: Locale, box: { width: number; height: number; max: number }) {
  const leading = locale === "ar" ? 1.34 : 1.06;
  for (let size = box.max; size > 24; size -= 2) {
    const lines = wrap(text, locale, size, box.width);
    if (lines && lines.length <= 3 && lines.length * size * leading <= box.height) return { lines, size, leading };
  }
  throw new Error(`The title "${text}" is too long for a share picture`);
}
