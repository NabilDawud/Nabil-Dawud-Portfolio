import test, { after, before } from "node:test";
import assert from "node:assert";
import React from "react";
import type { Browser, HTTPRequest, Page } from "puppeteer-core";
import { renderToString } from "react-dom/server";
import { FilmEnd, FilmPlayer } from "@/components/films/FilmPlayer";
import { WatchLink } from "@/components/films/WatchLink";
import type { FilmProject, Locale } from "@/data/types";
import { LanguageProvider, enDictionary } from "@/i18n";
import { getHomeProjects } from "@/lib/content/projects";
import { hasFilm } from "@/lib/films";
import { card, hurry, jumpTo, launch, named, plays, press, time, visit as open } from "../support/film-page";

const homeProjects = getHomeProjects();
const project = homeProjects.filter(hasFilm).find((p) => p.links.liveDemo && p.film.youtube.en && p.film.youtube.ar)!;
const { film, links, slug } = project;
const words = enDictionary.projects.film;

let browser: Browser;
before(async () => {
  browser = await launch();
});
after(() => browser.close());

const visit = (path: string, options?: Parameters<typeof open>[2]) => open(browser, path, options);
const file = (name: string) => `/films/${slug}/${name}.mp4`;
const watchLink = (locale: Locale = "en") => `${card(slug)} a[href="${film.youtube[locale]}"]`;

test("A film that starts can be seen when it gets the keyboard, or Safari leaves the keyboard where it was", async () => {
  // Chrome also gives the focus to a hidden film.
  const remember = `addEventListener("focusin", ({ target }) => {
    if (target.tagName === "VIDEO") window.focused = getComputedStyle(target).visibility;
  })`;
  const places = [["/", watchLink()], [`/projects/${slug}`, `.page-head a[href="${film.youtube.en}"]`]];
  for (const [path, button] of places) {
    const { page } = await visit(path, { ready: button, prepare: (page) => page.evaluateOnNewDocument(remember) });
    await press(page, button);
    await page.waitForFunction(() => document.activeElement?.tagName === "VIDEO", { timeout: 10_000 });
    assert.strictEqual(await page.evaluate("focused"), "visible", path);
    await page.close();
  }
});

test("The other language starts from the beginning", async () => {
  const { page } = await visit("/");
  await press(page, watchLink());
  await plays(page, file("en"));
  await jumpTo(page, 30);
  await press(page, named("button", "العربية"));
  await plays(page, file("ar"));
  assert.ok((await time(page)) < 15);
  assert.deepStrictEqual(
    await page.$$eval("dialog button[aria-pressed]", (buttons) => buttons.map((b) => [b.lang, b.ariaPressed])),
    [["en", "false"], ["ar", "true"]]
  );
  const youtube = await page.waitForSelector(named("link", words.youtube));
  assert.strictEqual(await youtube!.evaluate((link) => (link as HTMLAnchorElement).href), film.youtube.ar);
  await page.close();
});

test("A phone gets the small file", async () => {
  const { page } = await visit("/", { phone: true });
  await page.$eval(watchLink(), (link) => link.scrollIntoView({ block: "center", behavior: "instant" }));
  await page.tap(watchLink());
  await plays(page, file("en-small"));
  assert.ok(await page.$eval("dialog video", (video) => video.playsInline));
  await page.close();
});

test("The tiny films sound like the small ones, not louder", async () => {
  const { page } = await visit("/privacy", { ready: "main" });
  for (const { slug } of getHomeProjects().filter(hasFilm)) {
    for (const locale of ["en", "ar"]) {
      const [small, tiny] = await page.evaluate(
        (files) =>
          Promise.all(
            files.map(async (file) => {
              const bytes = await (await fetch(file)).arrayBuffer();
              const sound = await new OfflineAudioContext(1, 1, 48_000).decodeAudioData(bytes);
              const sides = Array.from({ length: sound.numberOfChannels }, (_, i) => sound.getChannelData(i));
              let sum = 0;
              let peak = 0;
              for (let i = 0; i < sound.length; i += 5) {
                const level = sides.reduce((all, side) => all + side[i], 0) / sides.length;
                sum += level ** 2;
                peak = Math.max(peak, Math.abs(level));
              }
              return { loudness: Math.sqrt((sum * 5) / sound.length), peak };
            })
          ),
        ["small", "tiny"].map((size) => `/films/${slug}/${locale}-${size}.mp4`)
      );
      const where = `${slug}, ${locale}: ${JSON.stringify({ small, tiny })}`;
      assert.ok(small.loudness > 0.01, `there is no sound: ${where}`);
      assert.ok(Math.abs(tiny.loudness / small.loudness - 1) < 0.1, where);
      // More than 1 is cut off, which can be heard. The encoder itself goes a little over it.
      assert.ok(tiny.peak < 1.1, where);
    }
  }
  await page.close();
});

test("At the end come the live app and watching again", async () => {
  const { page } = await visit("/");
  await press(page, watchLink());
  await plays(page, file("en"));
  await page.$eval("dialog video", (video) => video.requestFullscreen());
  await jumpTo(page, 0.5);
  const live = await page.waitForSelector(named("link", enDictionary.projects.liveDemo), { visible: true, timeout: 10_000 });
  assert.deepStrictEqual(
    await live!.evaluate((link) => [link.getAttribute("href"), link.getAttribute("target"), link === document.activeElement]),
    [links.liveDemo, "_blank", true]
  );
  assert.strictEqual(await page.evaluate(() => document.fullscreenElement), null);
  await press(page, named("button", words.again));
  await plays(page, file("en"));
  assert.ok((await time(page)) < 15);
  assert.strictEqual(await page.$(named("link", enDictionary.projects.liveDemo)), null);
  await page.close();
});

/** What the films get: their files, an error, or no answer at all. */
class Internet {
  state: "on" | "broken" | "silent" = "on";
  private unanswered: HTTPRequest[] = [];

  async visit(before?: (page: Page) => Promise<unknown>) {
    const prepare = async (page: Page) => {
      await before?.(page);
      await page.setRequestInterception(true);
      page.on("request", (request) => {
        if (this.state === "on" || !new URL(request.url()).pathname.startsWith("/films/")) return void request.continue();
        if (this.state === "broken") return void request.respond({ status: 404 });
        this.unanswered.push(request);
      });
    };
    return (await visit("/", { prepare })).page;
  }

  /** The answers come after all. */
  comesBack() {
    this.state = "on";
    // A request that the page has given up cannot be answered.
    for (const request of this.unanswered.splice(0)) request.continue().catch(() => {});
  }
}

const ALERT = 'dialog [role="alert"]';
const failure = (page: Page) => page.waitForSelector(ALERT, { visible: true, timeout: 10_000 });

/** The film plays, and this is where it does. */
async function goesOn(page: Page, secondsBeforeTheEnd: number) {
  await plays(page, file("en"));
  const left = film.seconds.en - (await time(page));
  assert.ok(left > secondsBeforeTheEnd - 15 && left < secondsBeforeTheEnd + 1, `${left} seconds are left, not ${secondsBeforeTheEnd}`);
  assert.strictEqual(await page.$(ALERT), null);
}

test("When the film cannot be loaded, the window says so, points to YouTube and can try again", async () => {
  const internet = new Internet();
  const page = await internet.visit();
  internet.state = "broken";
  await press(page, watchLink());
  const alert = await failure(page);
  assert.match(await alert!.evaluate((element) => element.textContent ?? ""), new RegExp(words.failed));
  assert.strictEqual(await page.$eval(`${ALERT} a`, (link) => (link as HTMLAnchorElement).href), film.youtube.en);
  internet.state = "on";
  await press(page, named("button", words.retry));
  await plays(page, file("en"));
  assert.strictEqual(await page.$(ALERT), null);
  await page.close();
});

test("When the internet breaks in the middle, trying again goes on where the film stopped", async () => {
  const internet = new Internet();
  const page = await internet.visit();
  await press(page, watchLink());
  await plays(page, file("en"));
  internet.state = "broken";
  await jumpTo(page, 50);
  await failure(page);
  // The first try comes too early.
  await press(page, named("button", words.retry));
  await failure(page);
  internet.state = "on";
  await press(page, named("button", words.retry));
  await goesOn(page, 50);

  // The other language still starts from its beginning.
  internet.state = "broken";
  await jumpTo(page, 20);
  await failure(page);
  internet.state = "on";
  await press(page, named("button", "العربية"));
  await plays(page, file("ar"));
  assert.ok((await time(page)) < 15);
  await page.close();
});

test("A film that gets stuck without an error, as in Safari, does not stay silent", async () => {
  const internet = new Internet();
  const page = await internet.visit(hurry);
  await press(page, watchLink());
  await plays(page, file("en"));
  await page.$eval("dialog video", (video) => video.requestFullscreen());
  internet.state = "silent";
  await jumpTo(page, 50);
  await failure(page);
  assert.strictEqual(await page.evaluate(() => document.fullscreenElement), null, "the message can be seen");
  assert.strictEqual(await page.evaluate(() => document.activeElement?.textContent), words.retry, "the keyboard is on the button");
  assert.strictEqual(await page.$eval("dialog video", (video) => video.networkState), 0, "nothing is loaded any more");
  internet.comesBack();
  await press(page, named("button", words.retry));
  await goesOn(page, 50);

  internet.state = "silent";
  await jumpTo(page, 25);
  await failure(page);
  internet.state = "on";
  await press(page, named("button", words.retry));
  await goesOn(page, 25);
  await page.close();
});

type ProviderProps = React.ComponentProps<typeof LanguageProvider>;
const render = (child: React.ReactElement) =>
  renderToString(React.createElement(LanguageProvider, { initialLocale: "en" } as ProviderProps, child));
const nothing = () => {};

test("A project without a live app ends with watching again alone", () => {
  const html = render(React.createElement(FilmEnd, { project: { ...project, links: {} }, onAgain: nothing }));
  assert.ok(html.includes(words.again));
  assert.ok(!html.includes("<a "), html);
});

test("Without a YouTube link nothing points to YouTube", () => {
  const alone: FilmProject = { ...project, film: { ...film, youtube: {} } };
  const html =
    render(React.createElement(WatchLink, { project: alone, onWatch: nothing })) +
    render(React.createElement(FilmPlayer, { project: alone } as React.ComponentProps<typeof FilmPlayer>));
  assert.doesNotMatch(html, /youtu/i);
  assert.match(html, /<button[^>]*>.*Watch the video/);
});
