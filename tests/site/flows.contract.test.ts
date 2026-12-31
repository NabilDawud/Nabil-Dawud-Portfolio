import test, { after, before } from "node:test";
import assert from "node:assert";
import puppeteer, { type Browser, type HTTPRequest, type Page } from "puppeteer-core";
import { personalBrand } from "@/data/personal";
import { arDictionary, enDictionary } from "@/i18n";
import { getAllProjects } from "@/lib/content/projects";
import { resolveChromePath } from "../support/browser-env.mjs";

// Needs a running site: TEST_BASE_URL=http://localhost:3000
const base = process.env.TEST_BASE_URL ?? "http://localhost:3000";

let browser: Browser;
before(async () => {
  browser = await puppeteer.launch({ executablePath: resolveChromePath(), args: ["--no-sandbox"] });
});
after(() => browser.close());

/** One see-through dot, sent for every picture: real ones are slow to make on a fresh build. */
const DOT = Buffer.from("R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7", "base64");

/** The buttons in the HTML do nothing until React has taken over the page. */
const ready = (page: Page) =>
  page.waitForFunction(() => {
    const button = document.querySelector("main button");
    return button && Object.keys(button).some((key) => key.startsWith("__reactProps"));
  });

async function open(path: string, answer?: (request: HTTPRequest) => void): Promise<Page> {
  const page = await browser.newPage();
  await page.setRequestInterception(true);
  page.on("request", (request) => {
    if (request.resourceType() === "image") void request.respond({ contentType: "image/gif", body: DOT });
    else if (answer && request.method() === "POST") answer(request);
    else void request.continue();
  });
  await page.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]);
  await page.setViewport({ width: 1280, height: 900 });
  await page.goto(base + path, { waitUntil: "load" });
  await ready(page);
  return page;
}

test("The project filter follows the address, back and forward, and is kept by the way back from a project", async () => {
  const page = await open("/projects");
  const all = getAllProjects();
  const flagship = all.filter((project) => project.category === "flagship").length;
  const { all: allLabel, flagship: flagshipLabel } = enDictionary.projects.filters;
  const shows = (label: string, count: number) =>
    page.waitForFunction(
      (name, tiles) =>
        document.querySelector('main button[aria-pressed="true"]')?.textContent?.startsWith(name) &&
        document.querySelectorAll("main h2").length === tiles,
      { timeout: 5000 },
      label,
      count
    );
  assert.ok(flagship > 0 && flagship < all.length);
  await shows(allLabel, all.length);

  await page.locator(`main button ::-p-text(${flagshipLabel})`).click();
  await shows(flagshipLabel, flagship);
  assert.strictEqual(new URL(page.url()).search, "?category=flagship");

  await page.goBack();
  await shows(allLabel, all.length);
  await page.goForward();
  await shows(flagshipLabel, flagship);
  await page.reload({ waitUntil: "load" });
  await shows(flagshipLabel, flagship);

  await Promise.all([page.waitForNavigation(), page.click("main h2 a")]);
  await page.waitForFunction(() => location.search === "?from=flagship");
  await page.locator(`main a ::-p-text(${enDictionary.projects.caseStudy.backToProjects})`).click();
  await shows(flagshipLabel, flagship);

  await page.goto(`${base}/projects?category=nothing`, { waitUntil: "load" });
  await shows(allLabel, all.length);
  await page.close();
});

for (const [path, dictionary] of [
  ["/projects", enDictionary],
  ["/ar/projects", arDictionary],
] as const) {
  test(`${path}: the phone menu shows every profile, and nothing sticks out of a narrow screen`, async () => {
    const page = await open(path);
    await page.setViewport({ width: 320, height: 568 });
    await page.click(`header button[aria-label="${dictionary.nav.openMenu}"]`);
    const items = await page.$$eval('[role="dialog"] a, [role="dialog"] button', (all) =>
      all.map((item) => ({ href: item.getAttribute("href") ?? "", left: item.getBoundingClientRect().left, right: item.getBoundingClientRect().right }))
    );
    const profiles = Object.values(personalBrand.socials);
    assert.deepStrictEqual(items.map(({ href }) => href).filter((href) => profiles.includes(href)), profiles);
    assert.deepStrictEqual(items.filter(({ left, right }) => left < 0 || right > 320), []);
    await page.close();
  });
}

test("After a reload in the middle of a page, the bar at the top still covers the text", async () => {
  const page = await open("/projects");
  await page.evaluate(() => scrollTo({ top: 600, behavior: "instant" }));
  await page.reload({ waitUntil: "load" });
  await page.waitForFunction(() => scrollY > 500, { timeout: 5_000 });
  await page.waitForFunction(() => getComputedStyle(document.querySelector("header")!).backgroundColor !== "rgba(0, 0, 0, 0)", {
    timeout: 5_000,
  });
  await page.close();
});

test("A link opens the next page at its top", async () => {
  const page = await open("/projects");
  // Smooth scrolling is off for visitors who turned movement off.
  await page.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "no-preference" }]);
  const last = (await page.$$("main h2 a")).at(-1)!;
  await last.scrollIntoView();
  assert.ok((await page.evaluate(() => scrollY)) > 400);
  await last.click();
  await page.waitForSelector("main article h1");
  await new Promise((done) => setTimeout(done, 1_000));
  assert.strictEqual(await page.evaluate(() => scrollY), 0);
  await page.close();
});

for (const [path, next] of [["/about", "ArrowRight"], ["/ar/about", "ArrowLeft"]] as const) {
  test(`${path}: the certificate viewer works with the keyboard alone`, async () => {
    const page = await open(path);
    const button = await page.$('main button[aria-haspopup="dialog"][id^="btn-cert-"]');
    assert.ok(button);
    const id = await button.evaluate((element) => element.id);
    await button.focus();
    await page.keyboard.press("Enter");
    await page.waitForSelector('[role="dialog"][aria-modal="true"]');
    const state = () =>
      page.evaluate(() => ({
        title: document.getElementById("lightbox-title")?.textContent,
        inside: document.querySelector('[role="dialog"]')?.contains(document.activeElement),
        locked: getComputedStyle(document.body).overflow === "hidden",
      }));
    const first = await state();
    assert.ok(first.title);

    // Tab stays in the window, in both directions.
    for (const back of [false, true]) {
      if (back) await page.keyboard.down("Shift");
      for (let i = 0; i < 12; i++) {
        await page.keyboard.press("Tab");
        assert.strictEqual((await state()).inside, true);
      }
      if (back) await page.keyboard.up("Shift");
    }

    // The arrow in reading direction goes on; after the last comes the first.
    await page.keyboard.press(next);
    const second = await state();
    assert.notStrictEqual(second.title, first.title);
    assert.strictEqual(second.locked, true);
    await page.keyboard.press(next === "ArrowRight" ? "ArrowLeft" : "ArrowRight");
    assert.strictEqual((await state()).title, first.title);

    await page.keyboard.press("Escape");
    await page.waitForFunction(() => !document.querySelector('[role="dialog"]'));
    assert.strictEqual(await page.evaluate(() => document.activeElement?.id), id);
    assert.strictEqual(await page.evaluate(() => getComputedStyle(document.body).overflow === "hidden"), false);
    await page.close();
  });
}

for (const [path, t] of [["/contact", enDictionary], ["/ar/contact", arDictionary]] as const) {
  test(`${path}: a failed message keeps its text, a sent one clears the form`, async () => {
    // The answers are made up here, so no message is sent.
    let works = false;
    const sent: Record<string, string>[] = [];
    const page = await open(path, (request) => {
      sent.push(JSON.parse(request.postData() ?? "{}"));
      void request.respond(
        works
          ? { status: 200, contentType: "application/json", body: '{"success":true}' }
          : { status: 500, contentType: "application/json", body: '{"error":"English words of the server"}' }
      );
    });
    const typed = { name: "Test Visitor", email: "visitor@example.com", subject: "A test", message: "A message that never leaves the browser." };
    for (const [field, value] of Object.entries(typed)) await page.type(`#contact-${field}`, value);
    const values = () =>
      page.evaluate(() => Object.fromEntries([...document.querySelectorAll<HTMLInputElement>('[id^="contact-"]:is(input, textarea)')].map((e) => [e.id.slice(8), e.value])));
    const notice = (words: string) =>
      page.waitForFunction((expected) => document.querySelector('main [role="alert"]')?.textContent?.includes(expected), { timeout: 5000 }, words);

    await page.click('main form button[type="submit"]');
    await notice(t.contact.errorMessage);
    assert.deepStrictEqual(await values(), typed);

    works = true;
    await page.click('main form button[type="submit"]');
    await notice(t.contact.successMessage);
    assert.deepStrictEqual(await values(), { name: "", email: "", subject: "", message: "" });
    assert.deepStrictEqual(sent, [typed, typed].map((message) => ({ ...message, _hp_website: "" })));

    // The trap for robots can't be reached by people.
    const trap = await page.$eval("#_hp_website", (e) => ({ tab: (e as HTMLInputElement).tabIndex, hidden: Boolean(e.closest('[aria-hidden="true"]')) }));
    assert.deepStrictEqual(trap, { tab: -1, hidden: true });
    await page.close();
  });
}
