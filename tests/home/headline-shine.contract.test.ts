import test from "node:test";
import assert from "node:assert";
import puppeteer from "puppeteer-core";
import { resolveChromePath } from "../support/browser-env.mjs";

// Needs a running site: TEST_BASE_URL=http://localhost:3000
const base = process.env.TEST_BASE_URL ?? "http://localhost:3000";

test("The headline has no layer of its own inside the shine, or Safari leaves it invisible", async () => {
  const browser = await puppeteer.launch({ executablePath: resolveChromePath(), args: ["--no-sandbox"] });
  try {
    for (const path of ["/", "/ar"]) {
      for (const width of [1440, 1024, 390]) {
        const page = await browser.newPage();
        await page.setViewport({ width, height: 900 });
        await page.goto(base + path, { waitUntil: "load" });
        const seen = await page.evaluate(() => {
          const layers: string[] = [];
          let element = document.querySelector<HTMLElement>("#hero-heading");
          while (element && getComputedStyle(element).backgroundClip !== "text") {
            const { position, zIndex, transform, opacity, filter, willChange } = getComputedStyle(element);
            if (position !== "static" || zIndex !== "auto" || transform !== "none" || opacity !== "1" || filter !== "none" || willChange !== "auto") {
              layers.push(`${element.className}: ${position} ${zIndex} ${transform} ${opacity} ${filter} ${willChange}`);
            }
            element = element.parentElement;
          }
          const button = document.querySelector<HTMLElement>(".hero-copy a")!;
          const box = button.getBoundingClientRect();
          const top = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
          return { shine: Boolean(element), layers, buttonOnTop: button.contains(top) };
        });
        assert.deepStrictEqual(seen, { shine: true, layers: [], buttonOnTop: true }, `${path} at ${width} pixels`);
        await page.close();
      }
    }
  } finally {
    await browser.close();
  }
});
