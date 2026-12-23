import test from "node:test";
import assert from "node:assert";
import puppeteer, { type Page } from "puppeteer-core";
import { resolveChromePath } from "../support/browser-env.mjs";

// Needs a running site: TEST_BASE_URL=http://localhost:3000
const base = process.env.TEST_BASE_URL ?? "http://localhost:3000";

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

async function withPage(path: string, width: number, run: (page: Page) => Promise<void>) {
  const browser = await puppeteer.launch({ executablePath: resolveChromePath(), args: ["--no-sandbox"] });
  try {
    const page = await browser.newPage();
    await page.setViewport({ width, height: 800 });
    await page.goto(base + path, { waitUntil: "load" });
    await page.waitForFunction(() => Object.keys(document.querySelector("header button") ?? {}).some((key) => key.startsWith("__reactProps")));
    await run(page);
  } finally {
    await browser.close();
  }
}

/** An iPhone moves the page when its keyboard opens, and the header redraws. */
async function movePage(page: Page) {
  await page.evaluate(() => window.scrollTo(0, 200));
  await page.waitForFunction(() => document.querySelector("header")?.classList.contains("bg-obsidian"));
  await wait(200);
}

for (const path of ["/contact", "/ar/contact"]) {
  test(`Typing in the CV window goes on when the page moves behind it (${path})`, async () => {
    await withPage(path, 1440, async (page) => {
      const opener = await page.evaluateHandle(() => {
        const shown = [...document.querySelectorAll<HTMLElement>("header button")].filter((button) => button.offsetParent !== null);
        return shown[shown.length - 1];
      });
      await opener.focus();
      await page.keyboard.press("Enter");
      await page.waitForSelector("#cv-fullName");
      await wait(150);
      await page.click("#cv-fullName");
      await page.keyboard.type("Test ");
      await movePage(page);
      await page.keyboard.type("Visitor");
      assert.strictEqual(await page.$eval("#cv-fullName", (input) => (input as HTMLInputElement).value), "Test Visitor");

      await page.keyboard.press("Escape");
      await page.waitForFunction(() => !document.querySelector("#cv-fullName"));
      assert.ok(await opener.evaluate((button) => button === document.activeElement), "the focus goes back to the button that opened the window");
    });
  });
}

test("The phone menu keeps its place when the page moves behind it", async () => {
  await withPage("/contact", 390, async (page) => {
    await page.click("header button[aria-expanded]");
    await page.waitForSelector('[role="dialog"]');
    await wait(150);
    await page.keyboard.press("Tab");
    const place = () => page.evaluate(() => document.activeElement?.textContent);
    const before = await place();
    assert.ok(before, "the focus is on a link of the menu");
    await movePage(page);
    assert.strictEqual(await place(), before);
  });
});
