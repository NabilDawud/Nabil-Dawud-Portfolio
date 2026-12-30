import test from "node:test";
import assert from "node:assert";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { prepareFilm } from "../../scripts/lib/film";
import { readFilm } from "../../scripts/lib/mp4";
import { FILM_FILES } from "@/lib/content/films";
import { loadProjects } from "@/lib/content/projects";

const FILM = path.resolve("tests/fixtures/film.mp4");
const SILENT = path.resolve("tests/fixtures/film-silent.mp4");

/** A small site, a folder with a finished video, and a stand-in for ffmpeg. */
function setUp({ covers = ["ar", "en"] } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "film-"));
  const root = path.join(dir, "site");
  const folder = path.join(dir, "videos", "shop");
  const content = path.join(root, "content", "projects");
  fs.mkdirSync(content, { recursive: true });
  fs.mkdirSync(path.join(folder, "covers"), { recursive: true });
  fs.copyFileSync("content/projects/orbit.json", path.join(content, "orbit.json"));
  for (const name of ["shop.mp4", "shop-en.mp4"]) fs.copyFileSync(FILM, path.join(folder, name));
  for (const name of ["shop-loop.mp4", "shop-loop-en.mp4"]) fs.copyFileSync(SILENT, path.join(folder, name));
  for (const locale of covers) fs.writeFileSync(path.join(folder, "covers", `cover-${locale}.webp`), `cover ${locale}`);

  // Copies a ready film to its last argument, without sound when asked to, and
  // writes down what it was asked.
  const ffmpeg = path.join(dir, "ffmpeg");
  fs.writeFileSync(
    ffmpeg,
    `#!/bin/sh\necho "$*" >> "${dir}/asked"\nfor last; do :; done\ncase " $* " in *" -an "*) cp "${SILENT}" "$last";; *) cp "${FILM}" "$last";; esac\n`,
    { mode: 0o755 }
  );

  const file = path.join(content, "orbit.json");
  return {
    root,
    folder,
    read: () => JSON.parse(fs.readFileSync(file, "utf8")),
    write: (project: unknown) => fs.writeFileSync(file, `${JSON.stringify(project, null, 2)}\n`),
    run: (options = {}) => prepareFilm("orbit", folder, { root, ffmpeg, today: "2026-12-30", ...options }),
    asked: () => fs.readFileSync(path.join(dir, "asked"), "utf8").trim().split("\n"),
    /** Everything in the site's folder, to prove that nothing was written. */
    files: () => fs.readdirSync(root, { recursive: true }).map(String).sort(),
    [Symbol.dispose]: () => fs.rmSync(dir, { recursive: true }),
  };
}

test("The reader finds length, size, sound and fast start", () => {
  const { seconds, ...film } = readFilm(FILM);
  assert.ok(Math.abs(seconds - 1.07) < 0.01, `${seconds} seconds`);
  assert.deepStrictEqual(film, { width: 64, height: 36, sound: true, startsFast: true });
  assert.strictEqual(readFilm(SILENT).sound, false);
});

test("The reader sees when a film has to be loaded to the end before it starts", () => {
  // The same film with its table of contents (moov) moved behind the pictures.
  const bytes = fs.readFileSync(FILM);
  const boxes: Record<string, Buffer> = {};
  for (let at = 0; at < bytes.length; at += bytes.readUInt32BE(at)) {
    boxes[bytes.toString("latin1", at + 4, at + 8)] = bytes.subarray(at, at + bytes.readUInt32BE(at));
  }
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "film-")), "late.mp4");
  fs.writeFileSync(file, Buffer.concat([boxes.ftyp, boxes.mdat, boxes.moov]));
  try {
    assert.strictEqual(readFilm(file).startsFast, false);
  } finally {
    fs.rmSync(path.dirname(file), { recursive: true });
  }
});

test("The command makes the eight files, takes the covers and fills in the film", async () => {
  using site = setUp();
  const before = site.read();
  const { files, missingLinks } = await site.run();

  assert.deepStrictEqual(files.map((f) => f.name).sort(), [...FILM_FILES].sort());
  assert.deepStrictEqual(missingLinks, ["en", "ar"]);
  for (const name of FILM_FILES) {
    const made = readFilm(path.join(site.root, "public/films/orbit", name));
    assert.strictEqual(made.sound, !name.includes("loop"), name);
  }

  const { film, cover, ...after } = site.read();
  assert.match(film.version, /^[0-9a-f]{8}$/);
  assert.deepStrictEqual(film, { youtube: {}, seconds: { en: 1, ar: 1 }, date: "2026-12-30", version: film.version });
  const { cover: coverBefore, ...rest } = before;
  assert.deepStrictEqual(after, rest, "nothing else changes");
  assert.deepStrictEqual(cover, {
    ...coverBefore,
    image: "/assets/projects/orbit/cover/image.webp",
    imageAr: "/assets/projects/orbit/cover/imageAr.webp",
  });
  const picture = (src: string) => fs.readFileSync(path.join(site.root, "public", src), "utf8");
  assert.strictEqual(picture(cover.image), "cover en");
  assert.strictEqual(picture(cover.imageAr), "cover ar");
});

test("The pictures stay with the voice", async () => {
  using site = setUp();
  await site.run();
  // Of 60 pictures a second, 30 stay. Left alone, ffmpeg drops the others only
  // when it is already late, and every picture comes 50 ms after its sound.
  for (const command of site.asked()) {
    const early = Number(/ -r 30 .*-frame_drop_threshold (\S+) /.exec(command)?.[1]);
    assert.ok(early > 0 && early <= 0.5, command);
  }
});

test("The tiny film never needs more than a slow line gives, not even in a busy scene", async () => {
  using site = setUp();
  await site.run();
  const commands = site.asked().filter((command) => command.endsWith("-tiny.mp4"));
  assert.strictEqual(commands.length, 2);
  for (const command of commands) {
    const kbps = (option: string) => Number(new RegExp(` ${option} (\\d+)k `).exec(command)?.[1]);
    assert.ok(kbps("-maxrate") + kbps("-b:a") <= 350, command);
    // What a busy scene may borrow: less than three seconds of a line with 400 kbit/s.
    assert.ok(kbps("-bufsize") <= 1_000, command);
  }
});

test("New fields stand where the dashboard puts them", async () => {
  using site = setUp();
  const { cover: phone, ...project } = site.read();
  site.write(Object.fromEntries(Object.entries(project).flatMap(([key, value]) => (key === "diagram" ? [[key, value], ["phone", phone]] : [[key, value]]))));
  await site.run();
  const keys = Object.keys(site.read());
  assert.deepStrictEqual(keys.slice(keys.indexOf("diagram"), keys.indexOf("title")), ["diagram", "cover", "phone", "film"]);
});

test("With one cover, both languages use it", async () => {
  using site = setUp({ covers: ["ar"] });
  const project = site.read();
  site.write({ ...project, cover: { ...project.cover, imageAr: "/assets/projects/orbit/cover/imageAr.webp" } });
  await site.run();
  const { cover } = site.read();
  assert.ok(!("imageAr" in cover));
  assert.strictEqual(fs.readFileSync(path.join(site.root, "public", cover.image), "utf8"), "cover ar");
});

test("Running it again keeps the links, and without a change also the day", async () => {
  using site = setUp();
  await site.run();
  const project = site.read();
  const youtube = { en: "https://youtu.be/a" };
  site.write({ ...project, film: { ...project.film, youtube } });
  const { missingLinks } = await site.run({ today: "2027-01-15" });
  assert.deepStrictEqual(site.read().film, { ...project.film, youtube });
  assert.deepStrictEqual(missingLinks, ["ar"]);
});

test("What is missing is named, and nothing is written", async () => {
  using site = setUp();
  const before = site.files();
  await assert.rejects(site.run({ ffmpeg: "/no/such/ffmpeg" }), /ffmpeg/);
  await assert.rejects(prepareFilm("shopp", site.folder, { root: site.root }), /no project "shopp".*orbit/i);
  fs.rmSync(path.join(site.folder, "shop-loop-en.mp4"));
  fs.rmSync(path.join(site.folder, "covers/cover-ar.webp"));
  await assert.rejects(site.run(), /shop-loop-en\.mp4.*covers\/cover-ar\.webp/);
  assert.deepStrictEqual(site.files(), before);
});

test("A film that comes out broken is not put on the site", async () => {
  using site = setUp();
  const before = site.files();
  const broken = path.join(site.folder, "broken-ffmpeg");
  // Answers "done", but every film has no sound.
  fs.writeFileSync(broken, `#!/bin/sh\nfor last; do :; done\ncp "${SILENT}" "$last"\n`, { mode: 0o755 });
  await assert.rejects(site.run({ ffmpeg: broken }), /ar\.mp4.*sound/);
  assert.deepStrictEqual(site.files(), before);
  assert.strictEqual(site.read().film, undefined);
});

test("The films on the site are ready for the web", () => {
  const projects = loadProjects({ includeDrafts: true }).filter((p) => p.film);
  assert.ok(projects.length > 0, "at least one project has a film");
  for (const { slug, film } of projects) {
    for (const locale of ["en", "ar"] as const) {
      const made = (size: string) => {
        const file = path.join("public/films", slug, `${locale}${size}.mp4`);
        return { ...readFilm(file), megabytes: fs.statSync(file).size / 1e6 };
      };
      const [full, small, tiny, loop] = ["", "-small", "-tiny", "-loop"].map(made);
      const where = `${slug}, ${locale}`;
      for (const f of [full, small, tiny, loop]) assert.ok(f.startsFast, `${where}: starts before it is loaded`);
      assert.deepStrictEqual([full.height, small.height, tiny.height, loop.height], [1080, 720, 480, 720], where);
      assert.deepStrictEqual([full.sound, small.sound, tiny.sound, loop.sound], [true, true, true, false], where);
      for (const f of [full, small, tiny]) assert.ok(Math.abs(f.seconds - film!.seconds[locale]) <= 1, `${where}: length`);
      assert.ok(small.megabytes < full.megabytes, `${where}: the small one is smaller`);
      assert.ok(full.megabytes < 30, `${where}: ${full.megabytes} MB`);
      const kbps = (tiny.megabytes * 8_000) / tiny.seconds;
      assert.ok(kbps < 360, `${where}: the tiny one needs ${kbps.toFixed(0)} kbit/s`);
      assert.ok(loop.megabytes < 1, `${where}: loop of ${loop.megabytes} MB`);
    }
  }
});
