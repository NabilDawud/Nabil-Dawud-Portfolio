import test from "node:test";
import assert from "node:assert";
import puppeteer from "puppeteer-core";
import { arDictionary, enDictionary } from "@/i18n";
import { resolveChromePath } from "../support/browser-env.mjs";

// Needs a running site: TEST_BASE_URL=http://localhost:3000
const base = process.env.TEST_BASE_URL ?? "http://localhost:3000";

const en = { lang: "en", t: enDictionary, links: ["/projects", "/"] };
const ar = { lang: "ar", t: arDictionary, links: ["/ar/projects", "/ar"] };
const missing = [
  { path: "/no-such-page", ...en },
  { path: "/about/no-such-page", ...en },
  { path: "/projects/no-such-project", ...en },
  { path: "/ar/no-such-page", ...ar },
  { path: "/ar/projects/a/b", ...ar },
  { path: "/ar/projects/no-such-project", ...ar },
];

for (const path of [...missing.map((page) => page.path), "/api/nothing", "/assets/nothing.png"]) {
  test(`${path} answers 404 and stays out of search engines`, async () => {
    const response = await fetch(base + path);
    assert.strictEqual(response.status, 404);
    assert.match(await response.text(), /<meta name="robots" content="noindex/);
  });
}

for (const { path, lang, t, links } of missing) {
  test(`${path} arrives as a finished page in the visitor's language, before any script runs`, async () => {
    const html = await (await fetch(base + path)).text();
    assert.match(html, new RegExp(`<html lang="${lang}" dir="${lang === "ar" ? "rtl" : "ltr"}"`));
    assert.match(html, new RegExp(`<title>${t.missing.tabTitle} \\|`));
    const main = html.slice(html.indexOf("<main"), html.indexOf("</main>"));
    assert.match(main, new RegExp(`<h1[^>]*>${t.missing.title}</h1>`));
    assert.deepStrictEqual([...main.matchAll(/<a [^>]*href="([^"]+)"/g)].map(([, href]) => href), links);
    assert.match(html, /<header/);
    assert.match(html, /<footer/);
  });
}

test("The page-not-found page works in a browser: no errors, and its links lead back", async () => {
  const browser = await puppeteer.launch({ executablePath: resolveChromePath(), args: ["--no-sandbox"] });
  try {
    const page = await browser.newPage();
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(String(error)));
    for (const { path, lang, t, links } of [missing[0], missing[3]]) {
      await page.goto(base + path, { waitUntil: "networkidle0" });
      const seen = await page.evaluate(() => ({
        lang: document.documentElement.lang,
        dir: document.documentElement.dir,
        heading: document.querySelector(".missing h1")?.textContent,
      }));
      assert.deepStrictEqual(seen, { lang, dir: lang === "ar" ? "rtl" : "ltr", heading: t.missing.title }, path);
      await Promise.all([page.waitForNavigation(), page.click(`.missing a[href="${links[0]}"]`)]);
      assert.strictEqual(new URL(page.url()).pathname, links[0]);
    }
    assert.deepStrictEqual(errors, []);
  } finally {
    await browser.close();
  }
});
