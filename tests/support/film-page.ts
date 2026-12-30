// Shared by the browser tests of the videos.
// They need a running site: TEST_BASE_URL=http://localhost:3000
import assert from "node:assert";
import puppeteer, { type Browser, type Page } from "puppeteer-core";
import { resolveChromePath } from "./browser-env.mjs";

export const base = process.env.TEST_BASE_URL ?? "http://localhost:3000";

/** Chrome asks the computer whether it has a mouse, and GitHub's computers have none. A phone or a tablet page stays a touch screen. */
const MOUSE = "--blink-settings=primaryHoverType=2,availableHoverTypes=2,primaryPointerType=4,availablePointerTypes=4";

/** Without a screen, Chrome hides its scrollbars. */
export const launch = ({ scrollbars = false } = {}) =>
  puppeteer.launch({
    executablePath: resolveChromePath(),
    args: ["--no-sandbox", MOUSE],
    ignoreDefaultArgs: scrollbars ? ["--hide-scrollbars"] : [],
  });

export const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

/** Looks again and again until it is good; a busy computer needs time. A failure tells what was seen last. */
export async function until<T>(look: () => Promise<T>, good: (seen: T) => boolean, what: string, ms = 25_000) {
  let seen = await look();
  for (const from = Date.now(); !good(seen); seen = await look()) {
    if (Date.now() - from > ms) assert.fail(`${what}: ${JSON.stringify(seen)}`);
    await wait(100);
  }
}

/** The card of a project, on any page. */
export const card = (slug: string) => `article:has(.tile-open[href$="/projects/${slug}"])`;

export interface Visit {
  page: Page;
  /** Every request for a film or a loop, without the version. */
  films: string[];
  errors: string[];
}

const SCREENS = {
  computer: { width: 1440, height: 900 },
  tablet: { width: 1180, height: 820, isMobile: true, hasTouch: true },
  phone: { width: 390, height: 844, isMobile: true, hasTouch: true },
};

interface VisitOptions {
  phone?: boolean;
  tablet?: boolean;
  /** Runs before the page is opened. */
  prepare?: (page: Page) => Promise<unknown>;
  /** Something that React brings to life. */
  ready?: string;
  /** Another way to the site, like a slow line. */
  site?: string;
}

export async function visit(
  browser: Browser,
  path: string,
  { phone = false, tablet = false, prepare, ready = "article .tile-open", site = base }: VisitOptions = {}
): Promise<Visit> {
  const page = await browser.newPage();
  const films: string[] = [];
  const errors: string[] = [];
  page.on("request", (request) => {
    const { pathname } = new URL(request.url());
    if (pathname.startsWith("/films/")) films.push(pathname);
  });
  page.on("pageerror", (error) => errors.push(String(error)));
  await page.setViewport(SCREENS[phone ? "phone" : tablet ? "tablet" : "computer"]);
  await prepare?.(page);
  await page.goto(site + path, { waitUntil: "load" });
  await page.waitForFunction(
    (selector) => {
      const element = document.querySelector(selector);
      return element && Object.keys(element).some((key) => key.startsWith("__reactProps"));
    },
    {},
    ready
  );
  return { page, films, errors };
}

/**
 * Use as `prepare`: remembers every video that was ever started, also the ones
 * that are no longer on the page.
 */
export const listen = (page: Page) =>
  page.evaluateOnNewDocument(`{
    const started = new Set();
    const { play } = HTMLMediaElement.prototype;
    HTMLMediaElement.prototype.play = function () { started.add(this); return play.call(this); };
    window.heard = () => [...started].filter((video) => !video.paused && !video.muted).length;
  }`);

/** How many videos can be heard right now. Needs `listen`. */
export const heard = (page: Page) => page.evaluate("heard()") as Promise<number>;

/** Use as `prepare`: the seconds that a film may wait pass ten times faster. */
export const hurry = (page: Page) =>
  page.evaluateOnNewDocument(`{
    const { setInterval } = window;
    window.setInterval = (run, ms, ...rest) => setInterval(run, ms === 1000 ? 100 : ms, ...rest);
  }`);

/** Something on the page, found the way a screen reader names it. */
export const named = (role: "button" | "link", name: string, within = "dialog[open]") =>
  `${within} ::-p-aria([name="${name}"][role="${role}"])`;

export const press = async (page: Page, selector: string) =>
  (await page.waitForSelector(selector, { visible: true, timeout: 10_000 }))!.click();

/** Waits until the film can be seen and heard. */
export async function plays(page: Page, wanted: string, within = "dialog[open]") {
  const look = () =>
    page.evaluate((selector) => {
      const video = document.querySelector<HTMLVideoElement>(selector);
      if (!video) return null;
      const { paused, muted, volume, currentTime, readyState, networkState, error } = video;
      const { visibility } = getComputedStyle(video);
      return { file: new URL(video.src).pathname, paused, muted, volume, currentTime, readyState, networkState, error: error?.message, visibility };
    }, `${within} video`);
  await until(
    look,
    (film) =>
      film !== null && film.file === wanted && !film.paused && !film.muted && film.volume > 0 && film.currentTime > 0.1 && film.visibility === "visible",
    `${wanted} does not play`
  );
  // The player sees it with the film's next sign, up to a quarter of a second later. No visitor is faster than that.
  await page.$eval(`${within} video`, async (video) => {
    await new Promise((done) => {
      video.addEventListener("timeupdate", done, { once: true });
      setTimeout(done, 1_000);
    });
  });
}

export const jumpTo = (page: Page, secondsBeforeTheEnd: number, within = "dialog[open]") =>
  page.$eval(`${within} video`, (video, seconds) => void ((video as HTMLVideoElement).currentTime = (video as HTMLVideoElement).duration - seconds), secondsBeforeTheEnd);

export const time = (page: Page, within = "dialog[open]") =>
  page.$eval(`${within} video`, (video) => (video as HTMLVideoElement).currentTime);
