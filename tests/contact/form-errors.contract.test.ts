import test from "node:test";
import assert from "node:assert";
import puppeteer from "puppeteer-core";
import { arDictionary, enDictionary } from "@/i18n";
import { resolveChromePath } from "../support/browser-env.mjs";

// Needs a running site: TEST_BASE_URL=http://localhost:3000
// The server's answers are faked in the browser, so no message is ever sent.
const base = process.env.TEST_BASE_URL ?? "http://localhost:3000";

test("When sending fails, both forms say why in the visitor's language and keep the text", async () => {
  const browser = await puppeteer.launch({ executablePath: resolveChromePath(), args: ["--no-sandbox"] });
  try {
    for (const [home, t] of [["", enDictionary], ["/ar", arDictionary]] as const) {
      const page = await browser.newPage();
      let status = 0;
      await page.setRequestInterception(true);
      page.on("request", (request) => {
        if (request.method() !== "POST" || !request.url().includes("/api/")) return void request.continue();
        if (status === 0) return void request.abort();
        const body = JSON.stringify({ error: "English words from the server" });
        void request.respond({ status, contentType: "application/json", body });
      });
      const forms = [
        { path: `${home}/contact`, form: "main form", field: "[name=message]", failed: t.contact.errorMessage },
        { path: home || "/", form: "[role=dialog] form", field: "#cv-purpose", failed: t.cvRequest.errorGeneric },
      ];
      for (const { path, form, field, failed } of forms) {
        await page.goto(base + path, { waitUntil: "load" });
        if (form.startsWith("[role=dialog]")) {
          // The first click can come before the page is ready to answer it.
          await page.waitForFunction(
            (label) => {
              if (document.querySelector("[role=dialog]")) return true;
              [...document.querySelectorAll("main button")].find((b) => b.textContent?.trim() === label)?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
              return false;
            },
            { polling: 300, timeout: 15000 },
            t.hero.requestCv
          );
        }
        await page.type(field, "Hello there");
        for (const [answer, words] of [[429, t.common.tooManyMessages], [503, failed], [0, t.contact.networkError]] as const) {
          status = answer;
          await page.$eval(`${form} button[type=submit]`, (button) => (button as HTMLButtonElement).click());
          await page.waitForFunction(
            (text) => [...document.querySelectorAll("[role=alert]")].some((alert) => alert.textContent?.includes(text)),
            { timeout: 5000 },
            words
          );
        }
        assert.strictEqual(await page.$eval(field, (input) => (input as HTMLInputElement).value), "Hello there");
      }
      await page.close();
    }
  } finally {
    await browser.close();
  }
});
