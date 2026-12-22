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

// Next draws these pages in the browser, so only a real browser can check them.
test("A wrong address shows the page-not-found page in the visitor's language", async () => {
  const browser = await puppeteer.launch({ executablePath: resolveChromePath(), args: ["--no-sandbox"] });
  try {
    const page = await browser.newPage();
    for (const { path, lang, t, links } of missing) {
      await page.goto(base + path, { waitUntil: "load" });
      await page.waitForSelector(".missing h1", { timeout: 15000 });
      const seen = await page.evaluate(() => ({
        lang: document.documentElement.lang,
        dir: document.documentElement.dir,
        heading: document.querySelector(".missing h1")?.textContent,
        links: [...document.querySelectorAll(".missing a")].map((a) => a.getAttribute("href")),
      }));
      assert.deepStrictEqual(seen, { lang, dir: lang === "ar" ? "rtl" : "ltr", heading: t.missing.title, links }, path);
      if (!path.includes("no-such-project")) {
        await page.waitForFunction((title) => document.title.startsWith(title), { timeout: 5000 }, t.missing.tabTitle);
      }
    }
  } finally {
    await browser.close();
  }
});
