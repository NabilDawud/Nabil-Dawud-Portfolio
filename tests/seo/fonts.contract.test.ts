import test from "node:test";
import assert from "node:assert";
import fs from "node:fs";
import puppeteer, { type Page } from "puppeteer-core";
import { resolveChromePath } from "../support/browser-env.mjs";

// Needs a running site: TEST_BASE_URL=http://localhost:3000
const base = process.env.TEST_BASE_URL ?? "http://localhost:3000";

const own = {
  en: ["geist-latin", "plus-jakarta-sans-latin"],
  ar: ["alexandria-arabic", "ibm-plex-sans-arabic-arabic-400", "ibm-plex-sans-arabic-arabic-600"],
};
const name = (url: string) => url.split("/").pop()!.split(".")[0];

test("Every font file is used by fonts.css, and the other way round", () => {
  const css = fs.readFileSync("src/app/fonts.css", "utf8");
  const used = [...css.matchAll(/fonts\/([a-z0-9-]+\.woff2)"/g)].map(([, file]) => file).sort();
  assert.deepStrictEqual(used, fs.readdirSync("src/assets/fonts").filter((file) => file.endsWith(".woff2")).sort());
});

for (const [path, locale] of [["/", "en"], ["/projects/dukkanak", "en"], ["/no-such-page", "en"], ["/ar", "ar"], ["/ar/about", "ar"], ["/ar/no-such-page", "ar"]] as const) {
  test(`${path} preloads only the fonts of its own language, once`, async () => {
    // Saved pages name them in the HTML; the 404 page, made on request, in a header.
    const response = await fetch(base + path);
    const html = await response.text();
    const links = [
      ...html.matchAll(/<link rel="preload" href="([^"]+\.woff2)"/g),
      ...(response.headers.get("link") ?? "").matchAll(/<([^>]+\.woff2)>; rel=preload/g),
    ].map(([, href]) => href);
    assert.deepStrictEqual(links.map(name).sort(), own[locale]);
  });
}

/** The font files a page downloaded: those it needed itself, and those that came after it had finished loading. */
const fontFiles = async (page: Page) => {
  const files = await page.evaluate(() => {
    const finished = (performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming).loadEventStart;
    return performance
      .getEntriesByType("resource")
      .filter((file) => file.name.includes(".woff2"))
      .map((file) => ({ url: file.name, later: finished > 0 && file.startTime >= finished }));
  });
  return { first: files.filter((f) => !f.later).map((f) => name(f.url)), later: files.filter((f) => f.later).map((f) => name(f.url)) };
};
const otherFontsReady = (locale: string) =>
  locale === "en"
    ? document.fonts.check('700 16px "Plus Jakarta Sans"', "a") && document.fonts.check('400 16px "Geist"', "a")
    : document.fonts.check('700 16px "Alexandria"', "ا") && document.fonts.check('600 16px "IBM Plex Sans Arabic"', "ا");

test("A phone first downloads only the fonts it shows, then the other language's, and none twice", async () => {
  const browser = await puppeteer.launch({ executablePath: resolveChromePath(), args: ["--no-sandbox"] });
  try {
    // An English page still needs one Arabic file at once, for the word on its language button.
    for (const [path, others, allowed, next, later] of [
      ["/", /arabic|alexandria/, ["ibm-plex-sans-arabic-arabic-400"], "ar", ["alexandria-arabic", "ibm-plex-sans-arabic-arabic-600"]],
      ["/ar", /geist|jakarta/, [], "en", ["geist-latin", "plus-jakarta-sans-latin"]],
    ] as const) {
      const page = await browser.newPage();
      await page.setViewport({ width: 390, height: 844, isMobile: true });
      await page.goto(base + path, { waitUntil: "load" });
      await page.waitForFunction(otherFontsReady, { polling: 100, timeout: 15000 }, next);
      const files = await fontFiles(page);
      assert.ok(files.first.length > 0);
      assert.deepStrictEqual(files.first.filter((file) => others.test(file)), allowed, path);
      assert.deepStrictEqual(files.later.filter((file) => others.test(file)).sort(), later, path);
      const all = [...files.first, ...files.later];
      assert.strictEqual(new Set(all).size, all.length, `${path} downloads a font twice: ${all}`);
      await page.close();
    }
  } finally {
    await browser.close();
  }
});

test("A visitor who saves data gets the other language's fonts only on asking for them", async () => {
  const browser = await puppeteer.launch({ executablePath: resolveChromePath(), args: ["--no-sandbox"] });
  try {
    const page = await browser.newPage();
    await page.evaluateOnNewDocument(() => Object.defineProperty(navigator, "connection", { value: { saveData: true } }));
    await page.goto(base, { waitUntil: "load" });
    await new Promise((done) => setTimeout(done, 3000));
    assert.strictEqual(await page.evaluate(otherFontsReady, "ar"), false);
    await page.focus('header button[lang="ar"]');
    await page.waitForFunction(otherFontsReady, { polling: 100, timeout: 15000 }, "ar");
  } finally {
    await browser.close();
  }
});

test("The other language's fonts are ready when the page switches to it", async () => {
  const browser = await puppeteer.launch({ executablePath: resolveChromePath(), args: ["--no-sandbox"] });
  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1280, height: 800 });
    await page.goto(base, { waitUntil: "networkidle0" });
    const ready = page.evaluate(
      () =>
        new Promise((done) => {
          new MutationObserver(() => {
            if (document.documentElement.dir === "rtl") {
              done(document.fonts.check('700 16px "Alexandria"', "ا") && document.fonts.check('400 16px "IBM Plex Sans Arabic"', "ا"));
            }
          }).observe(document.documentElement, { attributes: true });
        })
    );
    await page.click('header button[lang="ar"]');
    assert.strictEqual(await ready, true);
  } finally {
    await browser.close();
  }
});

test("With the fonts there, the text changes within the click, without a pause", async () => {
  const browser = await puppeteer.launch({ executablePath: resolveChromePath(), args: ["--no-sandbox"] });
  try {
    const page = await browser.newPage();
    await page.goto(base, { waitUntil: "load" });
    await page.waitForFunction(otherFontsReady, { polling: 100, timeout: 15000 }, "ar");
    const heading = await page.evaluate(async () => {
      document.querySelector<HTMLButtonElement>('header button[lang="ar"]')!.click();
      // Only what belongs to the click itself runs here: no timers, no new tasks.
      for (let i = 0; i < 50; i++) await null;
      return document.querySelector("h1")?.textContent;
    });
    assert.match(heading ?? "", /[\u0600-\u06FF]/);
  } finally {
    await browser.close();
  }
});

test("A double click on the language button switches once", async () => {
  const browser = await puppeteer.launch({ executablePath: resolveChromePath(), args: ["--no-sandbox"] });
  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1280, height: 800 });
    await page.goto(base, { waitUntil: "networkidle0" });
    await page.evaluate(() => {
      const button = document.querySelector<HTMLButtonElement>('header button[lang="ar"]')!;
      button.click();
      button.click();
    });
    // Not waiting for frames: the test browser's first tab sometimes stops drawing.
    await page.waitForFunction(() => location.pathname === "/ar", { polling: 100 });
    await new Promise((done) => setTimeout(done, 1500));
    const seen = await page.evaluate(() => ({ path: location.pathname, lang: document.documentElement.lang, h1: document.querySelector("h1")?.textContent }));
    assert.strictEqual(seen.path, "/ar");
    assert.strictEqual(seen.lang, "ar");
    assert.match(seen.h1 ?? "", /[\u0600-\u06FF]/);
  } finally {
    await browser.close();
  }
});
