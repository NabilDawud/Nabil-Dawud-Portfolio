import test from "node:test";
import assert from "node:assert";
import { filmLength, filmSize, filmUrl, hasFilm } from "@/lib/films";
import { normalizeProject } from "@/lib/content/normalize";
import { getAllProjects } from "@/lib/content/projects";
import { ContentValidationError, validateProject } from "@/lib/content/validate";

const film = {
  youtube: { en: "https://youtu.be/lzxJ6BnMavQ", ar: "https://www.youtube.com/watch?v=6_gdR_IhFyM" },
  seconds: { en: 121, ar: 144 },
  date: "2026-12-30",
  version: "3f2a9c1b",
};
const project = { ...getAllProjects().find((p) => p.cover)!, film };

/** What the validator says about a film, or nothing when it is fine. */
function issues(changes: Record<string, unknown>): string {
  try {
    validateProject({ ...project, ...changes }, "content/projects/x.json");
    return "";
  } catch (error) {
    assert.ok(error instanceof ContentValidationError);
    return error.message;
  }
}

test("A film has two lengths, a day and a version", () => {
  assert.strictEqual(issues({}), "");
  assert.match(issues({ film: { ...film, seconds: { en: 0, ar: 144 } } }), /film\.seconds\.en/);
  assert.match(issues({ film: { ...film, seconds: { en: 121 } } }), /film\.seconds\.ar/);
  assert.match(issues({ film: { ...film, date: "30.12.2026" } }), /film\.date/);
  assert.match(issues({ film: { ...film, version: "new" } }), /film\.version/);
  assert.match(issues({ film: { ...film, sound: true } }), /unknown field "film\.sound"/);
});

test("A film needs the wide picture it stands in", () => {
  assert.match(issues({ cover: undefined }), /film needs a wide picture/);
});

test("YouTube links are optional, one by one, and lead only to YouTube", () => {
  assert.strictEqual(issues({ film: { ...film, youtube: {} } }), "");
  assert.strictEqual(issues({ film: { ...film, youtube: { ar: film.youtube.ar } } }), "");
  for (const en of ["https://example.com/watch?v=1", "http://youtu.be/a", "https://youtube.com.example.com/a", ""]) {
    assert.match(issues({ film: { ...film, youtube: { en } } }), /film\.youtube\.en/, en);
  }
});

test("Links without the prepared files say which command to run", () => {
  assert.match(issues({ film: { youtube: film.youtube } }), /npm run film/);
});

test("The dashboard's empty video field is no film", () => {
  for (const empty of [
    { youtube: {}, seconds: {} },
    { youtube: { en: null, ar: null }, seconds: { en: null, ar: null }, date: null, version: "" },
    null,
  ]) {
    assert.ok(!("film" in (normalizeProject({ slug: "x", film: empty }) as object)), JSON.stringify(empty));
  }
});

test("A missing YouTube link stays missing", () => {
  const saved = { ...film, youtube: { en: film.youtube.en, ar: null } };
  const { film: clean } = normalizeProject({ slug: "x", film: saved }) as { film: typeof film };
  assert.deepStrictEqual(clean, { ...film, youtube: { en: film.youtube.en } });
});

test("Only a project with a film and a wide picture counts as one with a film", () => {
  assert.strictEqual(hasFilm(project), true);
  assert.strictEqual(hasFilm({ ...project, film: undefined }), false);
});

test("Each file of a film has its own address, with the version", () => {
  const dukkanak = { slug: "dukkanak", film };
  assert.strictEqual(filmUrl(dukkanak, "en", "full"), "/films/dukkanak/en.mp4?v=3f2a9c1b");
  assert.strictEqual(filmUrl(dukkanak, "ar", "small"), "/films/dukkanak/ar-small.mp4?v=3f2a9c1b");
  assert.strictEqual(filmUrl(dukkanak, "en", "tiny"), "/films/dukkanak/en-tiny.mp4?v=3f2a9c1b");
  assert.strictEqual(filmUrl(dukkanak, "ar", "loop"), "/films/dukkanak/ar-loop.mp4?v=3f2a9c1b");
});

test("Slow internet gets the tiny film, other phones the small one, and everybody else the full one", (t) => {
  const visitor = (device: "phone" | "computer", connection?: { effectiveType?: string; saveData?: boolean }, reducedData = false) => {
    const matches = (query: string) => (query.includes("coarse") ? device === "phone" : query.includes("reduced-data") && reducedData);
    const here = {
      window: { matchMedia: (query: string) => ({ matches: matches(query) }) },
      screen: device === "phone" ? { width: 844, height: 390 } : { width: 1366, height: 768 },
      navigator: { connection },
    };
    for (const [name, value] of Object.entries(here)) Object.defineProperty(globalThis, name, { value, configurable: true });
    return filmSize();
  };
  const before = ["window", "screen", "navigator"].map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)] as const);
  t.after(() => {
    for (const [name, had] of before) {
      if (had) Object.defineProperty(globalThis, name, had);
      else Reflect.deleteProperty(globalThis, name);
    }
  });

  // Safari and Firefox don't tell how fast the internet is.
  assert.deepStrictEqual([visitor("computer"), visitor("phone")], ["full", "small"]);
  assert.deepStrictEqual([visitor("computer", { effectiveType: "4g" }), visitor("phone", { effectiveType: "4g" })], ["full", "small"]);
  for (const device of ["computer", "phone"] as const) {
    for (const effectiveType of ["3g", "2g", "slow-2g"]) assert.strictEqual(visitor(device, { effectiveType }), "tiny", `${device}, ${effectiveType}`);
    assert.strictEqual(visitor(device, { effectiveType: "4g", saveData: true }), "tiny", `${device} that saves data`);
    assert.strictEqual(visitor(device, undefined, true), "tiny", `${device} that asks for less data`);
  }
});

test("A length reads like on a clock", () => {
  assert.deepStrictEqual([121, 60, 9, 144].map(filmLength), ["2:01", "1:00", "0:09", "2:24"]);
});
