import test, { after, afterEach, before, beforeEach } from "node:test";
import assert from "node:assert";
import type { Browser, Page } from "puppeteer-core";
import type { Locale } from "@/data/types";
import { arDictionary, enDictionary } from "@/i18n";
import { getHomeProjects } from "@/lib/content/projects";
import { hasFilm } from "@/lib/films";
import { card, hurry, jumpTo, launch, named, plays, press, time, until, visit as open, wait } from "../support/film-page";
import { SlowLine } from "../support/slow-line";

const dictionaries = { en: enDictionary, ar: arDictionary };
const { film, slug } = getHomeProjects().filter(hasFilm).find((p) => p.film.youtube.en && p.film.youtube.ar)!;
const words = enDictionary.projects.film;

let browser: Browser;
before(async () => {
  browser = await launch();
});
after(() => browser.close());

let line: SlowLine;
let page: Page;
beforeEach(async () => {
  line = await SlowLine.open();
});
afterEach(async () => {
  await page.close();
  line.close();
});

const file = (name: string) => `/films/${slug}/${name}.mp4`;
const watchLink = (locale: Locale = "en") => `${card(slug)} a[href="${film.youtube[locale]}"]`;

/** So slow that no picture arrives while the player waits, ten times shorter than for a visitor: 1.5 and 6 seconds. */
const STUCK = 200;
/** Faster than the film. */
const FINE = 8_000;

async function visit(path = "/", options: Parameters<typeof open>[2] = {}) {
  const prepare = async (page: Page) => {
    await hurry(page);
    await options.prepare?.(page);
  };
  const visited = await open(browser, path, { ...options, prepare, site: line.url });
  page = visited.page;
  // Now, and not when the button is pressed: the film should not share the line with pictures that come into view.
  await page.$eval(card(slug), (tile) => tile.scrollIntoView({ block: "center", behavior: "instant" }));
  await page.waitForNetworkIdle({ idleTime: 500 });
  return visited;
}

const STATUS = 'dialog [role="status"]';
const ALERT = 'dialog [role="alert"]';

/** What stands on the film while it waits. */
const message = () =>
  page.evaluate((selector) => {
    const status = document.querySelector<HTMLElement>(selector);
    return status?.checkVisibility({ opacityProperty: true, visibilityProperty: true }) ? status.innerText.trim() : "";
  }, STATUS);
const says = (text: string) => until(message, (seen) => seen.startsWith(text), `the film does not say "${text}"`, 10_000);
const saysNothing = () => until(message, (seen) => seen === "", "the message stays");
const failure = () => page.waitForSelector(ALERT, { visible: true, timeout: 15_000 });
const youtubeOf = (selector: string) => page.$eval(`${selector} a`, (link) => (link as HTMLAnchorElement).href);

for (const locale of ["en", "ar"] as const) {
  test(`A film that starts slowly says that it is loading, then that the internet is slow, and never begins again (${locale})`, async () => {
    const { film: words } = dictionaries[locale].projects;
    await visit(locale === "en" ? "/" : "/ar");
    line.kbps = STUCK;
    await press(page, watchLink(locale));
    await says(words.loading);
    // With its controls, Chrome puts a grey box over the cover until the film is there.
    assert.strictEqual(await page.$("dialog video[controls]"), null, "the cover can be seen");
    await says(words.slow);
    assert.strictEqual(await youtubeOf(STATUS), film.youtube[locale]);
    assert.ok(line.of(file(locale)).at(-1)!.open, "it goes on loading");
    line.kbps = FINE;
    await plays(page, file(locale));
    await saysNothing();
    assert.ok(await page.$("dialog video[controls]"));
    assert.strictEqual(await page.$(ALERT), null);
    assert.strictEqual(line.of(file(locale)).length, 1, "what was downloaded is used");
  });
}

test("The other language has its own time, and the first one stops loading", async () => {
  await visit();
  line.kbps = STUCK;
  await press(page, watchLink());
  await says(words.slow);
  await press(page, named("button", "العربية"));
  await says(words.loading);
  await until(async () => line.of(file("en")).some((answer) => answer.open), (open) => !open, "the English film goes on loading");
  await says(words.slow);
  assert.strictEqual(await youtubeOf(STATUS), film.youtube.ar);
  line.kbps = FINE;
  await plays(page, file("ar"));
  await saysNothing();
  assert.strictEqual(line.of(file("ar")).length, 1);
  // Back again, on a slow line.
  line.kbps = STUCK;
  await press(page, named("button", "English"));
  await says(words.loading);
  line.kbps = FINE;
  await plays(page, file("en"));
  assert.strictEqual(await page.$(ALERT), null);
});

test("A film that never starts is given up: nothing is downloaded any more, and trying again keeps what is there", async () => {
  await visit();
  line.kbps = STUCK;
  await press(page, watchLink());
  await failure();
  assert.strictEqual(await message(), "");
  assert.strictEqual(await youtubeOf(ALERT), film.youtube.en);
  const first = line.of(file("en"));
  await until(async () => first.some((answer) => answer.open), (open) => !open, "it goes on loading");
  const { sent } = first[0];
  assert.ok(sent > 50_000, `only ${sent} bytes came`);

  await press(page, named("button", words.retry));
  await says(words.loading);
  line.kbps = FINE;
  await plays(page, file("en"));
  assert.strictEqual(await page.$(ALERT), null);
  const again = line.of(file("en")).slice(first.length).filter(({ status }) => status === 206);
  assert.ok(Math.min(...again.map(({ from }) => from)) > sent / 2, `${sent} bytes were there: ${JSON.stringify(again)}`);
});

test("A film that gets stuck in the middle goes on from there, by itself or after trying again", async () => {
  await visit();
  line.kbps = FINE;
  await press(page, watchLink());
  await plays(page, file("en"));
  const left = async () => film.seconds.en - (await time(page));

  line.kbps = STUCK;
  await jumpTo(page, 60);
  await says(words.slow);
  line.kbps = FINE;
  await saysNothing();
  await plays(page, file("en"));
  assert.ok((await left()) > 45 && (await left()) < 61, `${await left()} seconds are left`);

  line.kbps = STUCK;
  await jumpTo(page, 30);
  await failure();
  line.kbps = FINE;
  await press(page, named("button", words.retry));
  await plays(page, file("en"));
  assert.ok((await left()) > 15 && (await left()) < 31, `${await left()} seconds are left`);
});

test("A browser that says that the film plays, while it stands still, is not believed", async () => {
  // Safari does that each time a film runs out of pictures on a slow line, and says nothing more.
  await visit();
  line.kbps = FINE;
  await press(page, watchLink());
  await plays(page, file("en"));
  line.kbps = STUCK;
  await jumpTo(page, 60);
  await says(words.loading);
  await page.$eval("dialog video", (video) => void video.dispatchEvent(new Event("playing")));
  await wait(300);
  assert.notStrictEqual(await message(), "", "the message is gone, and the film stands");
  await says(words.slow);
  await failure();
});

test("A browser that says late or never that the film waits is not needed", async () => {
  // Safari says it 4 to 8 seconds after a jump.
  const prepare = (page: Page) =>
    page.evaluateOnNewDocument(() => window.addEventListener("waiting", (event) => event.stopImmediatePropagation(), true));
  await visit("/", { prepare });
  line.kbps = FINE;
  await press(page, watchLink());
  await plays(page, file("en"));
  await saysNothing();
  line.kbps = STUCK;
  await jumpTo(page, 60);
  await says(words.loading);
  // Or the film is ready to play after the pause.
  line.kbps = 1;
  await page.$eval("dialog video", (video) => video.pause());
  await saysNothing();
  await page.$eval("dialog video", (video) => void video.play());
  await says(words.slow);
  line.kbps = FINE;
  await saysNothing();
  await plays(page, file("en"));
});

test("A film that only twitches gets no new time", async () => {
  // On a very slow line Chrome shows half a second every 20 seconds, and would go on like that for hours.
  await visit();
  line.kbps = FINE;
  await press(page, watchLink());
  await plays(page, file("en"));
  line.kbps = STUCK;
  await jumpTo(page, 60);
  await says(words.slow);
  await page.evaluate(`{
    window.film = document.querySelector("dialog video");
    const now = film.currentTime + 0.5;
    Object.defineProperty(film, "currentTime", { get: () => now, configurable: true });
    Object.defineProperty(film, "readyState", { get: () => 3, configurable: true });
    film.dispatchEvent(new Event("timeupdate"));
  }`);
  await saysNothing();
  await page.evaluate(`{
    delete film.currentTime;
    delete film.readyState;
    film.dispatchEvent(new Event("waiting"));
  }`);
  await until(message, Boolean, "it does not say that it waits");
  assert.ok((await message()).startsWith(words.slow), `the time began again: ${await message()}`);
  await failure();
});

test("A film that the visitor pauses is not given up", async () => {
  await visit();
  line.kbps = STUCK;
  await press(page, watchLink());
  await says(words.slow);
  // Or the film is ready to play after the pause.
  line.kbps = 1;
  await page.$eval("dialog video", (video) => video.pause());
  await saysNothing();
  await wait(6_500);
  assert.strictEqual(await page.$(ALERT), null);
  await page.$eval("dialog video", (video) => void video.play());
  await says(words.slow);
  await failure();
});

test("When the film goes on, the keyboard is not lost with the message", async () => {
  await visit();
  line.kbps = STUCK;
  await press(page, watchLink());
  await says(words.slow);
  await page.focus(`${STATUS} a`);
  line.kbps = FINE;
  await plays(page, file("en"));
  await saysNothing();
  assert.strictEqual(await page.evaluate(() => document.activeElement?.tagName), "VIDEO");
});

for (const locale of ["en", "ar"] as const) {
  test(`The message fits on the film on every screen, above the controls (${locale})`, async () => {
    await visit(locale === "en" ? "/" : "/ar");
    line.kbps = FINE;
    await press(page, watchLink(locale));
    await plays(page, file(locale));
    line.kbps = STUCK;
    await jumpTo(page, 60);
    await says(dictionaries[locale].projects.film.slow);
    for (const [width, height] of [[1440, 900], [844, 390], [390, 844], [320, 640]]) {
      await page.setViewport({ width, height });
      const [frame, box, link] = await page.evaluate(
        (selectors) => selectors.map((selector) => document.querySelector(selector)!.getBoundingClientRect().toJSON() as DOMRect),
        ["dialog video", `${STATUS} > *`, `${STATUS} a`]
      );
      const room = [box.left - frame.left, frame.right - box.right, box.top - frame.top, frame.bottom - box.bottom - 48];
      assert.ok(Math.min(...room) >= 0, `${width}x${height}: ${room.map(Math.round)}`);
      assert.ok(link.height >= 44, "large enough for a finger");
    }
  });
}

test("A film that the browser refuses to start waits for the visitor, not for the internet", async () => {
  const prepare = (page: Page) =>
    page.evaluateOnNewDocument(() => {
      HTMLMediaElement.prototype.play = () => Promise.reject(new DOMException("Not allowed", "NotAllowedError"));
    });
  await visit("/", { prepare });
  await press(page, watchLink());
  await page.waitForSelector("dialog video[controls]");
  await saysNothing();
  await wait(6_500);
  assert.strictEqual(await page.$(ALERT), null);
  assert.strictEqual(await message(), "");
});

/** Chrome's own slow mode: it answers late, and by itself Chrome calls that "3g". */
const thirdGeneration = async (page: Page) => {
  await page.emulateNetworkConditions({ download: 625_000, upload: 625_000, latency: 400 });
};

test("On 3g the cards move, a computer gets the tiny film, and it does not share the line with the card", async () => {
  await visit("/", { prepare: thirdGeneration });
  assert.strictEqual(await page.evaluate("navigator.connection.effectiveType"), "3g");
  line.kbps = STUCK;
  await page.hover(`${card(slug)} .tile-picture`);
  const loop = file("en-loop");
  await until(async () => line.of(loop).some((answer) => answer.sent > 0), Boolean, "the card stays a picture");
  await press(page, watchLink());
  await until(async () => line.of(file("en-tiny")).length, (count) => count > 0, "the tiny film is not loaded");
  await until(async () => line.of(loop).some((answer) => answer.open), (open) => !open, "the card goes on loading behind the film", 5_000);
  line.kbps = FINE;
  await plays(page, file("en-tiny"));
  await page.keyboard.press("Escape");
  await until(
    () => page.$eval(`${card(slug)} video`, (video) => !video.paused && video.currentTime > 0),
    Boolean,
    "the card does not move again after the film"
  );
});

test("At 400 kbit/s, the slow end of 3g, the film plays on and hardly ever stops", async () => {
  await visit("/", { prepare: thirdGeneration });
  line.kbps = 400;
  await press(page, watchLink());
  await page.waitForFunction(() => document.querySelector<HTMLVideoElement>("dialog video")!.currentTime > 0.1, { timeout: 20_000 });
  const from = await time(page);
  await wait(15_000);
  const played = (await time(page)) - from;
  assert.ok(played > 12, `in 15 seconds, ${played.toFixed(1)} seconds of the film were seen`);
  assert.strictEqual(await page.$(ALERT), null);
});

test("On 3g a card that was left for another page stops loading", async () => {
  await visit("/", { prepare: thirdGeneration });
  line.kbps = STUCK;
  await page.hover(`${card(slug)} .tile-picture`);
  const loop = file("en-loop");
  await until(async () => line.of(loop).some((answer) => answer.sent > 0), Boolean, "the card stays a picture");
  await page.click(`${card(slug)} .tile-open`);
  line.kbps = 1_000;
  await page.waitForFunction((path) => location.pathname === path, { timeout: 15_000 }, `/projects/${slug}`);
  const { sent } = line.of(loop).at(-1)!;
  await wait(1_500);
  assert.ok(line.of(loop).every((answer) => !answer.open && answer.sent < sent + 100_000), "the card goes on loading");
});
