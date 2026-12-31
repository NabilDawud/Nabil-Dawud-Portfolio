import test, { after, before } from "node:test";
import assert from "node:assert";
import type { Browser, Page } from "puppeteer-core";
import type { FilmProject, Locale } from "@/data/types";
import { arDictionary, enDictionary } from "@/i18n";
import { getAllProjects } from "@/lib/content/projects";
import { filmLength, hasFilm } from "@/lib/films";
import { filmData, SITE_URL } from "@/lib/seo";
import { base, jumpTo, launch, named, plays, press, time, visit as open, wait } from "../support/film-page";

const dictionaries = { en: enDictionary, ar: arDictionary };
const withFilm = getAllProjects().filter(hasFilm);
const project = withFilm.find((p) => p.film.youtube.en && p.film.youtube.ar)!;
const { film, slug } = project;
const FILM = "#film";

let browser: Browser;
before(async () => {
  browser = await launch();
});
after(() => browser.close());

const address = (name: string, locale: Locale) => `${locale === "ar" ? "/ar" : ""}/projects/${name}`;
const visit = (locale: Locale, prepare?: (page: Page) => Promise<unknown>) =>
  open(browser, address(slug, locale), { ready: `${FILM} button`, prepare });

/** The whole film is on the screen, under the header of the site. */
const inView = (page: Page) =>
  page.waitForFunction(
    () => {
      const film = document.querySelector("#film video")!.getBoundingClientRect();
      return film.top >= document.querySelector("header")!.getBoundingClientRect().bottom && film.bottom <= innerHeight;
    },
    { timeout: 5_000 }
  );

for (const locale of ["en", "ar"] as const) {
  test(`The button in the header starts the film and brings it into view (${locale})`, async () => {
    const { page, errors } = await visit(locale);
    await press(page, `.page-head a[href="${film.youtube[locale]}"]`);
    await plays(page, `/films/${slug}/${locale}.mp4`, FILM);
    await inView(page);
    assert.strictEqual(await page.evaluate(() => document.activeElement?.tagName), "VIDEO", "the keyboard controls the film");
    assert.strictEqual(await page.$("dialog"), null, "no window");
    assert.deepStrictEqual(errors, []);
    await page.close();
  });
}

test("Pressed again, the button in the header goes on with the film and does not begin again", async () => {
  const { page } = await visit("en");
  const button = `.page-head a[href="${film.youtube.en}"]`;
  await press(page, button);
  await plays(page, `/films/${slug}/en.mp4`, FILM);
  await jumpTo(page, 60, FILM);
  const from = film.seconds.en - 61;
  for (const paused of [false, true]) {
    if (paused) await page.$eval(`${FILM} video`, (video) => video.pause());
    await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
    await press(page, button);
    await wait(500);
    await plays(page, `/films/${slug}/en.mp4`, FILM);
    assert.ok((await time(page, FILM)) > from, `${paused ? "paused" : "playing"}: it plays from ${await time(page, FILM)}`);
    await inView(page);
    assert.strictEqual(await page.evaluate(() => document.activeElement?.tagName), "VIDEO");
  }
  await page.close();
});

test("The large play button starts it in place, and a small screen shows all of it", async () => {
  const { page } = await visit("en", (p) => p.setViewport({ width: 1366, height: 633 }));
  const { watch } = enDictionary.projects.film;
  const button = named("link", `${watch} · ${filmLength(film.seconds.en)}`, FILM);
  await press(page, button);
  await plays(page, `/films/${slug}/en.mp4`, FILM);
  await inView(page);
  assert.strictEqual(await page.$(button), null, "the button does not lie on the film");
  await page.close();
});

test("Nothing of the cover is seen beside the moving film", async () => {
  // On a low screen the film is narrower than its place.
  const { page } = await visit("en", (p) => p.setViewport({ width: 1366, height: 633 }));
  await press(page, `.page-head a[href="${film.youtube.en}"]`);
  await plays(page, `/films/${slug}/en.mp4`, FILM);
  await page.waitForFunction(() => !document.querySelector("#film img")!.checkVisibility({ opacityProperty: true, visibilityProperty: true }), {
    timeout: 3_000,
  });
  await page.close();
});

test("A visitor who only reads the page downloads no film", async () => {
  const { page, films, errors } = await visit("ar");
  for (let y = 0; y < (await page.evaluate(() => document.body.scrollHeight)); y += 700) {
    await page.evaluate((top) => scrollTo({ top, behavior: "instant" }), y);
    await wait(60);
  }
  assert.deepStrictEqual(films, []);
  assert.deepStrictEqual(errors, []);
  await page.close();
});

test("On a laptop the upper part of the film is visible as soon as the page opens", async () => {
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 789 });
  for (const { slug: name } of withFilm) {
    for (const locale of ["en", "ar"] as const) {
      await page.goto(base + address(name, locale), { waitUntil: "load" });
      const top = await page.$eval("#film video", (video) => video.getBoundingClientRect().top);
      assert.ok(789 - top > 180, `${name}, ${locale}: the film starts at ${Math.round(top)}`);
    }
  }
  await page.close();
});

test("The cover lies in the dark with a circle of light, which opens on the way to the film", async () => {
  const { page } = await visit("en", (p) => p.setViewport({ width: 1440, height: 789 }));
  const radius = () => page.$eval("#film .lamp", (lamp) => parseFloat(getComputedStyle(lamp).getPropertyValue("--r")));
  const closed = await radius();
  await page.$eval("#film video", (video) => video.scrollIntoView({ block: "center", behavior: "instant" }));
  await wait(300);
  const opened = await radius();
  const { width } = (await (await page.$("#film video"))!.boundingBox())!;
  assert.ok(closed < width / 2, `${closed} px when the page opens`);
  assert.ok(opened > width, `${opened} px in the middle of the screen`);
  await page.close();
});

// ---------- what search engines read ----------

async function pageData(path: string): Promise<{ html: string; film?: unknown }> {
  const html = await (await fetch(base + path)).text();
  const data = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((match) => JSON.parse(match[1]));
  return { html, film: data.find((entry) => entry["@type"] === "VideoObject") };
}

test("Search engines get the film with its picture, length and day", async () => {
  const made: FilmProject = { ...project, film: { youtube: {}, seconds: { en: 121, ar: 60 }, date: "2026-12-30", version: "3f2a9c1b" } };
  const { contentUrl, duration, uploadDate, thumbnailUrl, inLanguage } = filmData(made, "ar");
  assert.strictEqual(contentUrl, `${SITE_URL}/films/${slug}/ar.mp4?v=3f2a9c1b`);
  assert.strictEqual(duration, "PT1M0S");
  assert.strictEqual(filmData(made, "en").duration, "PT2M1S");
  assert.strictEqual(uploadDate, "2026-12-30T00:00:00+02:00");
  assert.strictEqual(thumbnailUrl, `${SITE_URL}${made.cover.imageAr ?? made.cover.image}`);
  assert.strictEqual(inLanguage, "ar");
  for (const locale of ["en", "ar"] as const) {
    assert.deepStrictEqual((await pageData(address(slug, locale))).film, JSON.parse(JSON.stringify(filmData(project, locale))));
  }
});

test("A project without a film has no watch button and tells search engines nothing about one", async () => {
  const without = getAllProjects().find((p) => !hasFilm(p))!;
  for (const locale of ["en", "ar"] as const) {
    const { html, film: found } = await pageData(address(without.slug, locale));
    assert.strictEqual(found, undefined);
    assert.ok(html.includes(without.title[locale]));
    assert.ok(!html.includes(dictionaries[locale].projects.film.watch));
  }
});
