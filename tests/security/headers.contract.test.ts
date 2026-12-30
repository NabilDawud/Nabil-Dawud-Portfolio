import test from "node:test";
import assert from "node:assert";
import puppeteer from "puppeteer-core";
import { resolveChromePath } from "../support/browser-env.mjs";
import { pagePolicy } from "@/lib/security-headers";

// Needs a running site: TEST_BASE_URL=http://localhost:3000
const base = process.env.TEST_BASE_URL ?? "http://localhost:3000";

const rules = (policy: string) => Object.fromEntries(policy.split("; ").map((rule) => rule.split(/ (.*)/).slice(0, 2)));

test("The live policy allows no other site; only previews know Vercel's toolbar", () => {
  assert.doesNotMatch(pagePolicy(), /https?:|\*|unsafe-eval|ws:/);
  assert.match(pagePolicy({ preview: true }), /https:\/\/vercel\.live/);
  assert.match(pagePolicy({ dev: true }), /unsafe-eval/);
});

for (const path of ["/", "/ar/about", "/projects/dukkanak", "/no-such-page", "/api/contact", "/assets/images/share-en.jpg", "/keystatic", "/api/keystatic/github/login"]) {
  test(`${path} carries the security headers`, async () => {
    const { headers } = await fetch(base + path, { redirect: "manual" });
    assert.strictEqual(headers.get("x-content-type-options"), "nosniff");
    assert.strictEqual(headers.get("x-frame-options"), "DENY");
    assert.strictEqual(headers.get("referrer-policy"), "strict-origin-when-cross-origin");
    assert.match(headers.get("permissions-policy") ?? "", /camera=\(\).*geolocation=\(\)/);
    const policy = rules(headers.get("content-security-policy") ?? "");
    assert.strictEqual(policy["frame-ancestors"], "'none'");
    assert.strictEqual(policy["object-src"], "'none'");
    assert.strictEqual(policy["base-uri"], "'self'");
    // The dashboard loads from GitHub and Google Fonts; the pages load only from the site.
    assert.strictEqual(policy["default-src"], path.includes("keystatic") ? undefined : "'self'");
  });
}

test("The CV approval page keeps its own stricter rules", async () => {
  const { headers } = await fetch(`${base}/api/cv-request/approve`);
  assert.strictEqual(headers.get("referrer-policy"), "no-referrer");
  assert.match(headers.get("content-security-policy") ?? "", /^default-src 'none'/);
  assert.doesNotMatch(headers.get("content-security-policy") ?? "", /script-src|connect-src/);
  assert.strictEqual(headers.get("x-content-type-options"), "nosniff");
});

test("No page, form, demo or viewer is stopped by the policy", async () => {
  const browser = await puppeteer.launch({ executablePath: resolveChromePath(), args: ["--no-sandbox"] });
  try {
    const stopped: string[] = [];
    let page = await browser.newPage();
    const open = async (path: string) => {
      await page.close();
      page = await browser.newPage();
      await page.setViewport({ width: 1280, height: 900 });
      page.on("console", (message) => {
        if (/content security policy|permissions-policy|refused to/i.test(message.text())) stopped.push(`${path}: ${message.text()}`);
      });
      page.on("pageerror", (error) => stopped.push(`${path}: ${error}`));
      await page.goto(base + path, { waitUntil: "networkidle2" });
      // Pictures further down load only when they come close.
      await page.evaluate(async () => {
        for (let y = 0; y < document.documentElement.scrollHeight; y += 700) {
          scrollTo({ top: y, behavior: "instant" });
          await new Promise((done) => setTimeout(done, 40));
        }
        scrollTo({ top: 0, behavior: "instant" });
      });
      await page.waitForNetworkIdle({ idleTime: 300, concurrency: 2 });
      const broken = await page.$$eval("img", (images) => images.filter((i) => i.complete && i.naturalWidth === 0 && i.currentSrc).map((i) => i.currentSrc));
      assert.deepStrictEqual(broken, [], path);
    };
    /** Clicks the first button of a demo a few times. */
    const play = (heading: string) =>
      page.evaluate(async (id) => {
        for (let i = 0; i < 4; i++) {
          document.querySelector<HTMLButtonElement>(`section[aria-labelledby="${id}"] button`)!.click();
          await new Promise((done) => setTimeout(done, 60));
        }
      }, heading);

    for (const path of ["/", "/ar", "/projects", "/projects/masar", "/ar/no-such-page"]) await open(path);
    for (const [path, demo] of [
      ["/projects/dukkanak", "order-demo-heading"],
      ["/ar/projects/meshwar", "booking-demo-heading"],
    ]) {
      await open(path);
      await play(demo);
      // The film comes from the site itself, so the policy lets it in.
      await page.evaluate(() => document.querySelector<HTMLButtonElement>("#film button")!.click());
      await page.waitForFunction(() => document.querySelector<HTMLVideoElement>("#film video")!.readyState >= 2);
    }

    await open("/about");
    await page.evaluate(() => [...document.querySelectorAll<HTMLButtonElement>("#main button, main button")].find((b) => b.querySelector("img"))?.click());
    await page.waitForSelector('[role="dialog"] img');

    // The answers are made up here, so no message is sent.
    await open("/contact");
    await page.setRequestInterception(true);
    const sent: string[] = [];
    page.on("request", (request) => {
      if (request.method() !== "POST") return void request.continue();
      sent.push(new URL(request.url()).pathname);
      void request.respond({ status: 200, contentType: "application/json", body: '{"success":true}' });
    });
    await page.evaluate(() => fetch("/api/contact", { method: "POST", body: "{}" }));
    assert.deepStrictEqual(sent, ["/api/contact"]);

    assert.deepStrictEqual(stopped, []);
  } finally {
    await browser.close();
  }
});

test("Another site can't put a page in a frame", async () => {
  const browser = await puppeteer.launch({ executablePath: resolveChromePath(), args: ["--no-sandbox"] });
  try {
    const page = await browser.newPage();
    const refused: string[] = [];
    page.on("console", (message) => refused.push(message.text()));
    await page.setContent(`<iframe src="${base}/contact"></iframe>`, { waitUntil: "load" });
    await new Promise((done) => setTimeout(done, 1000));
    const inside = await page.frames()[1]?.$("main").catch(() => null);
    assert.ok(!inside, "the page must not show inside a frame");
    assert.match(refused.join("\n"), /frame/i);
  } finally {
    await browser.close();
  }
});
