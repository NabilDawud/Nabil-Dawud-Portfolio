import test from "node:test";
import assert from "node:assert";
import fs from "node:fs";
import puppeteer from "puppeteer-core";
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

test("A phone downloads only the fonts it shows, and none twice", async () => {
  const browser = await puppeteer.launch({ executablePath: resolveChromePath(), args: ["--no-sandbox"] });
  try {
    // An English page still needs one Arabic file, for the word on its language button.
    for (const [path, others, allowed] of [
      ["/", /arabic|alexandria/, ["ibm-plex-sans-arabic-arabic-400"]],
      ["/ar", /geist|jakarta/, []],
    ] as const) {
      const page = await browser.newPage();
      await page.setViewport({ width: 390, height: 844, isMobile: true });
      const files: string[] = [];
      page.on("response", (response) => {
        if (response.url().includes(".woff2")) files.push(name(response.url()));
      });
      await page.goto(base + path, { waitUntil: "networkidle0" });
      assert.ok(files.length > 0);
      assert.strictEqual(new Set(files).size, files.length, `${path} downloads a font twice: ${files}`);
      assert.deepStrictEqual(files.filter((file) => others.test(file)), allowed, path);
      await page.close();
    }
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
    await page.waitForFunction(() => location.pathname === "/ar");
    await new Promise((done) => setTimeout(done, 1500));
    const seen = await page.evaluate(() => ({ path: location.pathname, lang: document.documentElement.lang, h1: document.querySelector("h1")?.textContent }));
    assert.strictEqual(seen.path, "/ar");
    assert.strictEqual(seen.lang, "ar");
    assert.match(seen.h1 ?? "", /[\u0600-\u06FF]/);
  } finally {
    await browser.close();
  }
});
