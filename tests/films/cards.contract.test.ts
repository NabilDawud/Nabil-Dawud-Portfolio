import test, { after, before } from "node:test";
import assert from "node:assert";
import type { Browser, Page } from "puppeteer-core";
import { arDictionary, enDictionary } from "@/i18n";
import { getHomeProjects } from "@/lib/content/projects";
import { hasFilm } from "@/lib/films";
import { card, launch, until, visit as open, wait } from "../support/film-page";

const [first, second] = getHomeProjects().filter(hasFilm).map((project) => project.slug);
const { stopLoops, playLoops } = enDictionary.projects.film;

let browser: Browser;
before(async () => {
  browser = await launch();
});
after(() => browser.close());

const visit = (path: string, options?: Parameters<typeof open>[2]) => open(browser, path, options);

const look = (page: Page, slug: string) => () =>
  page.$eval(`${card(slug)} video`, (element) => {
    const { paused, currentTime, readyState, networkState, error, dataset } = element as HTMLVideoElement;
    const { top, bottom } = element.getBoundingClientRect();
    return {
      paused, currentTime, readyState, networkState, error: error?.message, ...dataset, top, bottom,
      opacity: getComputedStyle(element).opacity,
      underPointer: element.closest(".tile")!.matches(":hover"),
    };
  });
const plays = (page: Page, slug: string) =>
  until(look(page, slug), (loop) => !loop.paused && loop.currentTime > 0 && loop.opacity === "1", `the loop of ${slug} does not play`);
const rests = (page: Page, slug: string) =>
  until(look(page, slug), (loop) => loop.paused && loop.opacity === "0", `the loop of ${slug} does not rest`);
const bringToMiddle = (page: Page, slug: string) =>
  page.$eval(`${card(slug)} .tile-picture`, (picture) => picture.scrollIntoView({ block: "center", behavior: "instant" }));

for (const phone of [false, true]) {
  test(`Scrolling through the home page downloads no video (${phone ? "phone" : "computer"})`, async () => {
    // The cards wait ten times longer here, so that a busy computer can't turn passing by into staying.
    const prepare = (page: Page) =>
      page.evaluateOnNewDocument(`{
        const { setTimeout } = window;
        window.setTimeout = (run, ms, ...rest) => setTimeout(run, ms >= 100 ? ms * 10 : ms, ...rest);
      }`);
    const { page, films, errors } = await visit("/", { phone, prepare });
    await page.evaluate(async () => {
      for (let y = 0; y < document.documentElement.scrollHeight; y += 400) {
        scrollTo({ top: y, behavior: "instant" });
        await new Promise((done) => setTimeout(done, 60));
      }
    });
    assert.deepStrictEqual([films, errors], [[], []]);
    await page.close();
  });
}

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
  // Both at once, so that a busy computer can't turn passing over into staying.
  await page.$eval(card(first), (tile) => {
    tile.dispatchEvent(new PointerEvent("pointerenter", { pointerType: "mouse" }));
    tile.dispatchEvent(new PointerEvent("pointerleave", { pointerType: "mouse" }));
  });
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

test("On a tablet one card of a row plays, and leaving the row downloads nothing more", async () => {
  const { page, films } = await visit("/", { tablet: true });
  const playing = () =>
    page.$$eval(".film-loop", (all) => (all as HTMLVideoElement[]).filter((loop) => !loop.paused && loop.currentTime > 0).length);
  await bringToMiddle(page, first);
  const [one, other] = [await look(page, first)(), await look(page, second)()];
  assert.strictEqual(one.top, other.top, "the two cards are side by side");
  // Either of the two may begin.
  await until(playing, (count) => count === 1, "no loop plays");
  await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
  await until(playing, (count) => count === 0, "a loop does not rest");
  await wait(400);
  assert.strictEqual(new Set(films).size, 1, films.join());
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
  ["has a very slow connection (2g)", connection({ saveData: false, effectiveType: "2g" })],
  ["has a very slow connection (slow-2g)", connection({ saveData: false, effectiveType: "slow-2g" })],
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
