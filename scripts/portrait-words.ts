/**
 * Draws the word sheets of the portrait (src/assets/portrait) again, after a
 * project was added or renamed. The build prints them onto the photo
 * (src/lib/pictures/portrait.ts).
 *
 *   npm run brand:words
 */
import fs from "node:fs";
import puppeteer from "puppeteer-core";
import sharp from "sharp";
import type { Locale } from "@/data/types";
import { getAllProjects } from "@/lib/content/projects";
import { resolveChromePath } from "../tests/support/browser-env.mjs";
import { portraitWords, wordText } from "./lib/portrait-words";

/** Small words for the face, larger ones for the clothes. Arabic needs more room between its lines. */
const SHEETS: { name: string; locale: Locale; width: number; height: number; size: number; line: number }[] = [
  { name: "en-body", locale: "en", width: 1936, height: 1793, size: 20, line: 21 },
  { name: "en-face", locale: "en", width: 1936, height: 1000, size: 11.5, line: 12 },
  { name: "en-phone-body", locale: "en", width: 1114, height: 1040, size: 17, line: 18 },
  { name: "en-phone-face", locale: "en", width: 1114, height: 560, size: 10.5, line: 11 },
  { name: "ar-body", locale: "ar", width: 1936, height: 1793, size: 20, line: 27 },
  { name: "ar-face", locale: "ar", width: 1936, height: 1000, size: 12, line: 15 },
  { name: "ar-phone-body", locale: "ar", width: 1114, height: 1040, size: 18, line: 24 },
  { name: "ar-phone-face", locale: "ar", width: 1114, height: 560, size: 11, line: 14 },
];

/** The site's own fonts. The first file that has a letter draws it. */
const FONTS: Record<Locale, string[]> = {
  en: ["plus-jakarta-sans-latin", "plus-jakarta-sans-latin-ext", "alexandria-arabic"],
  ar: ["alexandria-latin", "alexandria-latin-ext", "alexandria-arabic"],
};

const fontFace = (file: string) =>
  `@font-face { font-family: "${file}"; font-weight: 500 800; src: url(data:font/woff2;base64,${fs.readFileSync(`src/assets/fonts/${file}.woff2`, "base64")}); }`;

async function main() {
  const projects = getAllProjects();
  const browser = await puppeteer.launch({ executablePath: resolveChromePath(), args: ["--no-sandbox"] });
  try {
    for (const { name, locale, width, height, size, line } of SHEETS) {
      const page = await browser.newPage();
      await page.setViewport({ width, height, deviceScaleFactor: 2 });
      await page.setContent(`<!doctype html>
        <style>
          ${FONTS[locale].map(fontFace).join("\n")}
          body {
            margin: 0; overflow: hidden; background: #000; color: #fff; text-align: justify; word-spacing: 0.12em;
            font: 700 ${size}px/${line}px ${FONTS[locale].map((file) => `"${file}"`).join(", ")};
          }
        </style>
        <body dir="${locale === "ar" ? "rtl" : "ltr"}"></body>`);
      // More than enough for the whole sheet.
      const words = wordText(portraitWords(projects, locale), (width * height) / (size * line * 0.42));
      await page.$eval("body", (body, text) => (body.textContent = text), words);
      await page.evaluate(() => document.fonts.ready);
      const drawn = await page.screenshot();
      await page.close();

      const { size: bytes } = await sharp(drawn)
        .greyscale()
        .resize(width)
        .webp({ quality: 55, effort: 6 })
        .toFile(`src/assets/portrait/${name}.webp`);
      console.log(`src/assets/portrait/${name}.webp ${Math.round(bytes / 1024)} KB`);
    }
  } finally {
    await browser.close();
  }
}

main().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : err);
  process.exitCode = 1;
});
