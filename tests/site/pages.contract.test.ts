import { after, before, describe, test } from "node:test";
import assert from "node:assert";
import puppeteer, { type Browser } from "puppeteer-core";
import sitemap from "@/app/sitemap";
import { resolveChromePath } from "../support/browser-env.mjs";

// Needs a running site: TEST_BASE_URL=http://localhost:3000
const base = process.env.TEST_BASE_URL ?? "http://localhost:3000";

/** Every public page in both languages, from the sitemap, so new projects are checked too. */
const paths = sitemap().flatMap(({ url }) => {
  const path = new URL(url).pathname;
  return path.startsWith("/ar") ? [] : [path, path === "/" ? "/ar" : `/ar${path}`];
});

/** Each page is opened on a computer and on a phone, then made narrower. */
const DEVICES = [
  { widths: [1440, 768], height: 900, isMobile: false, hasTouch: false },
  { widths: [390, 320], height: 844, isMobile: true, hasTouch: true },
];

/** What the page looks like right now. Runs in the browser. */
function look() {
  const html = document.documentElement;
  const levels = [...document.querySelectorAll("h1, h2, h3, h4")].map((h) => Number(h.tagName[1]));
  const small = [...document.querySelectorAll<HTMLElement>("button, nav a, header a, footer a")]
    .filter((e) => e.checkVisibility({ visibilityProperty: true, opacityProperty: true }))
    .map((e) => ({ name: e.innerText || e.getAttribute("aria-label"), box: e.getBoundingClientRect() }))
    .filter(({ box }) => box.width > 1 && (box.width < 24 || box.height < 24))
    .map(({ name, box }) => `${name} ${Math.round(box.width)}x${Math.round(box.height)}`);
  return {
    lang: html.lang,
    dir: html.dir,
    width: innerWidth,
    tooWide: html.scrollWidth - html.clientWidth,
    h1: levels.filter((level) => level === 1).length,
    skipped: levels.filter((level, i) => i > 0 && level > levels[i - 1] + 1).length,
    landmarks: ["header", "main", "footer"].filter((name) => document.querySelectorAll(name).length === 0),
    small,
  };
}

let browser: Browser;
before(async () => {
  browser = await puppeteer.launch({ executablePath: resolveChromePath(), args: ["--no-sandbox"] });
});
after(() => browser.close());

describe("Every page fits every screen, and has one heading and no errors", { concurrency: 2 }, () => {
  for (const path of [...paths, "/no-such-page", "/ar/no-such-page"]) {
    test(path, async () => {
      const page = await browser.newPage();
      try {
        const errors: string[] = [];
        page.on("pageerror", (error) => errors.push(String(error)));
        await page.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]);
        const arabic = path.startsWith("/ar");
        for (const { widths, ...device } of DEVICES) {
          for (const width of widths) {
            await page.setViewport({ ...device, width });
            if (width === widths[0]) {
              const answer = await page.goto(base + path, { waitUntil: "load" });
              // 304: the same page as a moment ago.
              assert.ok((path.includes("no-such") ? [404] : [200, 304]).includes(answer?.status() ?? 0), `${path}: ${answer?.status()}`);
            }
            assert.deepStrictEqual(
              await page.evaluate(look),
              { lang: arabic ? "ar" : "en", dir: arabic ? "rtl" : "ltr", width, tooWide: 0, h1: 1, skipped: 0, landmarks: [], small: [] },
              `${path} at ${width} pixels`
            );
          }
        }
        assert.deepStrictEqual(errors, []);
      } finally {
        await page.close();
      }
    });
  }
});
