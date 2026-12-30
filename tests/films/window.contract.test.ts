import test, { after, before } from "node:test";
import assert from "node:assert";
import React from "react";
import type { Browser, Page } from "puppeteer-core";
import { renderToString } from "react-dom/server";
import { ProjectTile } from "@/components/projects/ProjectTile";
import type { Locale } from "@/data/types";
import { LanguageProvider, arDictionary, enDictionary } from "@/i18n";
import { getHomeProjects } from "@/lib/content/projects";
import { filmLength, hasFilm } from "@/lib/films";
import { base, card, heard, jumpTo, launch, listen, named, plays, press, visit as open, wait } from "../support/film-page";

const dictionaries = { en: enDictionary, ar: arDictionary };
const homeProjects = getHomeProjects();
const project = homeProjects.filter(hasFilm).find((p) => p.links.liveDemo && p.film.youtube.en && p.film.youtube.ar)!;
const { film, slug } = project;
const words = enDictionary.projects.film;

let browser: Browser;
before(async () => {
  browser = await launch();
});
after(() => browser.close());

const visit = (path: string, options?: Parameters<typeof open>[2]) => open(browser, path, options);
const file = (name: string) => `/films/${slug}/${name}.mp4`;
const watchLink = (locale: Locale = "en") => `${card(slug)} a[href="${film.youtube[locale]}"]`;
const isClosed = (page: Page) => page.waitForFunction(() => !document.querySelector("dialog"), { timeout: 5_000 });

for (const locale of ["en", "ar"] as const) {
  test(`The button on a card opens the film with sound, in the language of the page (${locale})`, async () => {
    const { page, films, errors } = await visit(locale === "en" ? "/" : "/ar");
    const address = page.url();
    assert.strictEqual(
      await page.$eval(watchLink(locale), (link) => link.textContent),
      `${dictionaries[locale].projects.film.watch} · ${filmLength(film.seconds[locale])}`
    );
    await press(page, watchLink(locale));
    await plays(page, file(locale));
    assert.strictEqual(page.url(), address);
    assert.ok(films.every((file) => file.endsWith(`/${locale}.mp4`) || file.endsWith(`/${locale}-loop.mp4`)), films.join());
    assert.ok(await page.evaluate(() => document.querySelector("dialog")!.contains(document.activeElement)), "the keyboard is in the window");
    assert.deepStrictEqual(errors, []);
    await page.close();
  });
}

test("Escape, the close button and a press beside the film close it, and the focus goes back", async () => {
  const { page } = await visit("/");
  const ways: Array<[string, () => Promise<unknown>]> = [
    ["Escape", () => page.keyboard.press("Escape")],
    ["the button", () => press(page, named("button", words.close))],
    ["beside the film", () => page.mouse.click(12, 450)],
  ];
  for (const [way, close] of ways) {
    await page.focus(watchLink());
    await page.keyboard.press("Enter");
    await plays(page, file("en"));
    const video = (await page.$("dialog video"))!;
    await close();
    await isClosed(page);
    // Nothing plays or loads any more.
    await page.waitForFunction((v) => v.paused && !v.hasAttribute("src") && v.networkState === v.NETWORK_EMPTY, { timeout: 5_000 }, video);
    assert.ok(await page.$eval(watchLink(), (link) => link === document.activeElement), `${way}: the focus is back on the button`);
  }
  await page.close();
});

test("Letting go of the time bar beside the film does not close it", async () => {
  const { page } = await visit("/");
  await press(page, watchLink());
  await plays(page, file("en"));
  await page.mouse.move(720, 450);
  await page.mouse.down();
  await page.mouse.move(12, 450, { steps: 4 });
  await page.mouse.up();
  await wait(300);
  assert.ok(await page.$("dialog[open]"));
  await page.close();
});

test("Opening, closing and switching quickly leaves one film at most", async () => {
  const { page, errors } = await visit("/", { prepare: listen });
  await press(page, watchLink());
  await press(page, named("button", "العربية"));
  await press(page, named("button", "English"));
  await page.keyboard.press("Escape");
  await isClosed(page);
  assert.strictEqual(await heard(page), 0);
  await press(page, watchLink());
  await page.keyboard.press("Escape");
  await isClosed(page);
  await press(page, watchLink());
  await press(page, named("button", "العربية"));
  await plays(page, file("ar"));
  assert.strictEqual(await heard(page), 1);
  await page.keyboard.press("Escape");
  await isClosed(page);
  assert.strictEqual(await heard(page), 0);
  assert.deepStrictEqual(errors, []);
  await page.close();
});

test("A link in the window ends the film, and the next page scrolls", async () => {
  const { page } = await visit("/", { prepare: listen });
  await press(page, watchLink());
  await plays(page, file("en"));
  await press(page, named("link", enDictionary.projects.readCase));
  await isClosed(page);
  assert.strictEqual(await heard(page), 0);
  await page.waitForFunction((path) => location.pathname === path, { timeout: 15_000 }, `/projects/${slug}`);
  // The new page first goes to its top.
  await page.waitForFunction(() => scrollY < 100, { timeout: 5_000 });
  await wait(600);
  await page.mouse.move(700, 400);
  await page.mouse.wheel({ deltaY: 700 });
  await page.waitForFunction(() => scrollY > 300, { timeout: 5_000 });
  await page.close();
});

test("While the film is open, the page behind it stays where it is", async () => {
  const { page } = await visit("/");
  await press(page, watchLink());
  await plays(page, file("en"));
  const before = await page.evaluate(() => scrollY);
  await page.mouse.move(12, 450);
  await page.mouse.wheel({ deltaY: 700 });
  await wait(400);
  assert.strictEqual(await page.evaluate(() => scrollY), before);
  await page.close();
});

test("When the scrollbar goes, the page behind the film does not move sideways", async () => {
  const withScrollbars = await launch({ scrollbars: true });
  try {
    const { page } = await open(withScrollbars, "/");
    const places = () => page.$$eval("header a, article", (all) => all.map((one) => one.getBoundingClientRect().x));
    assert.ok(await page.evaluate(() => document.documentElement.clientWidth < innerWidth), "there is no scrollbar");
    const before = await places();
    await press(page, watchLink());
    await plays(page, file("en"));
    assert.deepStrictEqual(await places(), before);
  } finally {
    await withScrollbars.close();
  }
});

for (const locale of ["en", "ar"] as const) {
  test(`On every screen the window keeps off the edges, and its end fits in one row (${locale})`, async () => {
    const { page } = await visit(locale === "en" ? "/projects" : "/ar/projects");
    await press(page, watchLink(locale));
    await plays(page, file(locale));
    await jumpTo(page, 0.5);
    await page.waitForSelector(named("button", dictionaries[locale].projects.film.again), { visible: true, timeout: 20_000 });
    for (const [width, height] of [[1440, 900], [1024, 1366], [768, 1024], [844, 390], [390, 844], [320, 640]]) {
      await page.setViewport({ width, height });
      const words = await page.$$eval("dialog[open] :is(p, a, button)", (all) => all.map((e) => e.getBoundingClientRect().toJSON() as DOMRect));
      const nearest = Math.min(...words.flatMap(({ left, right }) => [left, width - right]));
      assert.ok(nearest >= 8, `${width}x${height}: ${nearest.toFixed(1)} px from the edge`);
      const end = await page.$$eval("dialog[open] video ~ div :is(a, button)", (all) => all.map((e) => Math.round(e.getBoundingClientRect().top)));
      assert.deepStrictEqual([end.length, new Set(end).size], [2, 1], `${width}x${height}: two buttons in one row`);
    }
    await page.close();
  });
}

test("Before the scripts arrive, the button leads to YouTube", async () => {
  const page = await browser.newPage();
  await page.setJavaScriptEnabled(false);
  await page.goto(`${base}/`, { waitUntil: "load" });
  assert.deepStrictEqual(
    await page.$eval(watchLink(), (link) => [(link as HTMLAnchorElement).target, (link as HTMLAnchorElement).rel]),
    ["_blank", "noopener noreferrer"]
  );
  await page.close();
});

test("With Ctrl, the button is left to the browser and opens a tab", async () => {
  const { page } = await visit("/");
  const leftAlone = await page.$eval(watchLink(), (link) => {
    let prevented = true;
    // Look at the press after the page has handled it, then stop it: tests don't go to YouTube.
    addEventListener("click", (event) => {
      prevented = event.defaultPrevented;
      event.preventDefault();
    });
    link.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, ctrlKey: true }));
    return !prevented;
  });
  assert.ok(leftAlone);
  assert.strictEqual(await page.$("dialog"), null);
  await page.close();
});

type ProviderProps = React.ComponentProps<typeof LanguageProvider>;
const render = (child: React.ReactElement) =>
  renderToString(React.createElement(LanguageProvider, { initialLocale: "en" } as ProviderProps, child));

test("A card with a film offers to watch it, the others keep the gold hint", () => {
  for (const p of homeProjects) {
    const html = render(React.createElement(ProjectTile, { project: p }));
    assert.strictEqual(html.includes(words.watch), hasFilm(p), p.slug);
    assert.strictEqual(html.includes(enDictionary.projects.readCase), !hasFilm(p), p.slug);
  }
});
