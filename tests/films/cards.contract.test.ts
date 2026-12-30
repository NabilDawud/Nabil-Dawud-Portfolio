import test, { after, before } from "node:test";
import assert from "node:assert";
import puppeteer, { type Browser, type Page } from "puppeteer-core";
import { arDictionary, enDictionary } from "@/i18n";
import { getHomeProjects } from "@/lib/content/projects";
import { hasFilm } from "@/lib/films";
import { resolveChromePath } from "../support/browser-env.mjs";

// Needs a running site: TEST_BASE_URL=http://localhost:3000
const base = process.env.TEST_BASE_URL ?? "http://localhost:3000";

const [first, second] = getHomeProjects().filter(hasFilm).map((project) => project.slug);
const card = (slug: string) => `article:has(.tile-open[href$="/projects/${slug}"])`;
const { stopLoops, playLoops } = enDictionary.projects.film;

let browser: Browser;
before(async () => {
  browser = await puppeteer.launch({ executablePath: resolveChromePath(), args: ["--no-sandbox"] });
});
after(() => browser.close());

interface Visit {
  page: Page;
  /** Every request for a film or a loop, without the version. */
  films: string[];
  errors: string[];
}

async function visit(path: string, { phone = false, prepare }: { phone?: boolean; prepare?: (page: Page) => Promise<unknown> } = {}): Promise<Visit> {
  const page = await browser.newPage();
  const films: string[] = [];
  const errors: string[] = [];
  page.on("request", (request) => {
    const { pathname } = new URL(request.url());
    if (pathname.startsWith("/films/")) films.push(pathname);
  });
  page.on("pageerror", (error) => errors.push(String(error)));
  await page.setViewport(phone ? { width: 390, height: 844, isMobile: true, hasTouch: true } : { width: 1440, height: 900 });
  await prepare?.(page);
  await page.goto(base + path, { waitUntil: "load" });
  await page.waitForFunction(() => {
    const link = document.querySelector("article .tile-open");
    return link && Object.keys(link).some((key) => key.startsWith("__reactProps"));
  });
  return { page, films, errors };
}

const plays = (page: Page, slug: string) =>
  page.waitForFunction(
    (selector) => {
      const video = document.querySelector<HTMLVideoElement>(`${selector} video`);
      return video && !video.paused && video.currentTime > 0 && getComputedStyle(video).opacity === "1";
    },
    { timeout: 10_000 },
    card(slug)
  );
const rests = (page: Page, slug: string) =>
  page.waitForFunction(
    (selector) => {
      const video = document.querySelector<HTMLVideoElement>(`${selector} video`);
      return video && video.paused && getComputedStyle(video).opacity === "0";
    },
    { timeout: 10_000 },
    card(slug)
  );
const bringToMiddle = (page: Page, slug: string) =>
  page.$eval(`${card(slug)} .tile-picture`, (picture) => picture.scrollIntoView({ block: "center", behavior: "instant" }));
const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

test("Looking at the home page downloads no video", async () => {
  const { page, films, errors } = await visit("/");
  await page.evaluate(async () => {
    for (let y = 0; y < document.documentElement.scrollHeight; y += 400) {
      scrollTo({ top: y, behavior: "instant" });
      await new Promise((done) => setTimeout(done, 60));
    }
  });
  assert.deepStrictEqual([films, errors], [[], []]);
  await page.close();
});

test("The pointer on a card plays its silent loop, and leaving stops it", async () => {
  const { page, films } = await visit("/");
  await page.hover(`${card(first)} .tile-picture`);
  await plays(page, first);
  assert.deepStrictEqual([...new Set(films)], [`/films/${first}/en-loop.mp4`]);
  assert.strictEqual(await page.$eval(`${card(first)} video`, (video) => video.muted), true);
  await page.mouse.move(2, 2);
  await rests(page, first);
  await page.close();
});

test("No card is so narrow that it cuts the words in its film", async () => {
  const { page } = await visit("/");
  for (const width of [1440, 1024, 800, 390]) {
    await page.setViewport({ width, height: 900 });
    for (const slug of [first, second]) {
      const ratio = await page.$eval(`${card(slug)} .tile-picture`, (picture) => picture.clientWidth / picture.clientHeight);
      assert.ok(ratio > 1.6 && ratio < 1.8, `${slug} at ${width} px: ${ratio.toFixed(2)} (a film is 1.78)`);
    }
  }
  await page.close();
});

test("A pointer that only passes over a card downloads nothing", async () => {
  const { page, films } = await visit("/");
  await bringToMiddle(page, first);
  await page.hover(`${card(first)} .tile-picture`);
  await page.mouse.move(2, 2);
  await wait(500);
  assert.deepStrictEqual(films, []);
  await page.close();
});

test("With the keyboard, the loop plays while the card has the focus", async () => {
  const { page } = await visit("/");
  await page.focus(`${card(first)} .tile-open`);
  await plays(page, first);
  await page.focus(`${card(second)} .tile-open`);
  await plays(page, second);
  await rests(page, first);
  await page.close();
});

test("The Arabic page plays the Arabic loop", async () => {
  const { page, films } = await visit("/ar");
  await page.hover(`${card(first)} .tile-picture`);
  await plays(page, first);
  assert.deepStrictEqual([...new Set(films)], [`/films/${first}/ar-loop.mp4`]);
  assert.ok(await page.$(`${card(first)} button[aria-label="${arDictionary.projects.film.stopLoops}"]`));
  await page.close();
});

test("On a phone the loop plays in the middle of the screen, one at a time", async () => {
  const { page, films } = await visit("/", { phone: true });
  assert.deepStrictEqual(films, [], "nothing is loaded while the cards are below the screen");
  await bringToMiddle(page, first);
  await plays(page, first);
  await bringToMiddle(page, second);
  await plays(page, second);
  await rests(page, first);
  assert.deepStrictEqual([...new Set(films)], [`/films/${first}/en-loop.mp4`, `/films/${second}/en-loop.mp4`]);
  await page.close();
});

test("The button stops every loop until it is pressed again, and is large enough for a finger", async () => {
  const { page, films } = await visit("/", { phone: true });
  const button = (slug: string, label: string) => `${card(slug)} button[aria-label="${label}"]`;
  await bringToMiddle(page, first);
  await plays(page, first);

  const box = await (await page.waitForSelector(button(first, stopLoops), { visible: true }))!.boundingBox();
  assert.ok(box && box.width >= 44 && box.height >= 44, JSON.stringify(box));
  await page.tap(button(first, stopLoops));
  await rests(page, first);
  assert.ok(page.url().endsWith("/"), "the button is not part of the card's link");

  const before = films.length;
  await bringToMiddle(page, second);
  await page.waitForSelector(button(second, playLoops), { visible: true });
  await wait(400);
  assert.strictEqual(films.length, before, "nothing new is loaded");

  await page.tap(button(second, playLoops));
  await plays(page, second);
  await page.close();
});

const connection = (value: { saveData: boolean; effectiveType: string }) => (page: Page) =>
  page.evaluateOnNewDocument((v) => void Object.defineProperty(navigator, "connection", { value: v }), value);

for (const [who, prepare] of [
  ["turned movement off", (page: Page) => page.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }])],
  ["saves data", connection({ saveData: true, effectiveType: "4g" })],
  ["has a slow connection", connection({ saveData: false, effectiveType: "3g" })],
] as const) {
  test(`For a visitor who ${who}, a card stays a picture`, async () => {
    const { page, films } = await visit("/", { phone: true, prepare });
    await bringToMiddle(page, first);
    await wait(800);
    assert.deepStrictEqual(films, []);
    assert.strictEqual(await page.$$eval(".loop-button", (buttons) => buttons.filter((b) => getComputedStyle(b).visibility === "visible").length), 0);
    await page.close();
  });
}

test("A phone that refuses to play keeps the picture and reports nothing", async () => {
  // What an iPhone does in Low Power Mode.
  const prepare = (page: Page) =>
    page.evaluateOnNewDocument(() => {
      HTMLMediaElement.prototype.play = () => Promise.reject(new DOMException("Not allowed", "NotAllowedError"));
      addEventListener("unhandledrejection", (event) => setTimeout(() => { throw event.reason; }));
    });
  const { page, errors } = await visit("/", { phone: true, prepare });
  await bringToMiddle(page, first);
  await page.waitForFunction((selector) => document.querySelector(`${selector} video`)?.hasAttribute("src"), {}, card(first));
  await wait(400);
  assert.deepStrictEqual(errors, []);
  await rests(page, first);
  assert.strictEqual(await page.$$eval(".loop-button", (buttons) => buttons.filter((b) => getComputedStyle(b).visibility === "visible").length), 0);
  await page.close();
});
