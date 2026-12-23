import test, { after, before } from "node:test";
import assert from "node:assert";
import puppeteer, { type Browser } from "puppeteer-core";
import { resolveChromePath } from "../support/browser-env.mjs";

// Needs a running site: TEST_BASE_URL=http://localhost:3000
const base = process.env.TEST_BASE_URL ?? "http://localhost:3000";

const PAIRS = [
  ["/", "/ar"],
  ["/about", "/ar/about"],
  ["/projects/dukkanak", "/ar/projects/dukkanak"],
  ["/no-such-page", "/ar/no-such-page"],
] as const;

let browser: Browser;
before(async () => {
  browser = await puppeteer.launch({ executablePath: resolveChromePath(), args: ["--no-sandbox"] });
});
after(() => browser?.close());

for (const [en, ar] of PAIRS) {
  test(`The language link works before the scripts arrive (${en})`, async () => {
    const page = await browser.newPage();
    try {
      // Without scripts the page stays as it is on a slow connection, before they are there.
      await page.setJavaScriptEnabled(false);
      await page.goto(base + en, { waitUntil: "load" });
      for (const [from, to, lang] of [[en, ar, "ar"], [ar, en, "en"]] as const) {
        assert.strictEqual(new URL(page.url()).pathname, from);
        await Promise.all([page.waitForNavigation({ waitUntil: "load" }), page.click(`header a[lang="${lang}"]`)]);
        assert.strictEqual(new URL(page.url()).pathname, to);
        assert.strictEqual(await page.$eval("html", (html) => html.lang), lang);
      }
    } finally {
      await page.close();
    }
  });
}

test("Ctrl and a click opens the other language in a new tab and leaves this one alone", async () => {
  const page = await browser.newPage();
  try {
    await page.goto(base, { waitUntil: "networkidle0" });
    const opened = browser.waitForTarget((target) => target.url() === `${base}/ar`, { timeout: 10000 });
    await page.keyboard.down("Control");
    await page.click('header a[lang="ar"]');
    await page.keyboard.up("Control");
    const tab = await (await opened).page();
    assert.strictEqual(new URL(page.url()).pathname, "/");
    assert.strictEqual(await page.$eval("html", (html) => html.lang), "en");
    await tab?.close();
  } finally {
    await page.close();
  }
});
