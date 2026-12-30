import test from "node:test";
import assert from "node:assert";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { assertFilms, FILM_FILES } from "@/lib/content/films";
import { getAllProjects } from "@/lib/content/projects";
import { ContentValidationError } from "@/lib/content/validate";
import { securityHeaders } from "@/lib/security-headers";
import { config } from "@/proxy";

const film = { youtube: {}, seconds: { en: 1, ar: 1 }, date: "2026-12-30", version: "3f2a9c1b" };

test("A film without its files stops the build and says what to do", () => {
  const publicDir = fs.mkdtempSync(path.join(os.tmpdir(), "films-"));
  try {
    const project = { ...getAllProjects()[0], slug: "x", film };
    fs.mkdirSync(path.join(publicDir, "films", "x"), { recursive: true });
    for (const name of FILM_FILES) fs.writeFileSync(path.join(publicDir, "films", "x", name), "film");
    assert.doesNotThrow(() => assertFilms([project], publicDir));

    fs.rmSync(path.join(publicDir, "films", "x", "en-small.mp4"));
    assert.throws(() => assertFilms([project], publicDir), (error: unknown) => {
      assert.ok(error instanceof ContentValidationError);
      assert.match(error.message, /content\/projects\/x\.json.*\/films\/x\/en-small\.mp4 is missing.*npm run film/);
      return true;
    });
    assert.doesNotThrow(() => assertFilms([{ ...project, film: undefined }], publicDir), "no film, nothing to check");
  } finally {
    fs.rmSync(publicDir, { recursive: true });
  }
});

test("Each language has a full film, a small one, a tiny one and a loop", () => {
  assert.deepStrictEqual(
    [...FILM_FILES].sort(),
    ["ar-loop.mp4", "ar-small.mp4", "ar-tiny.mp4", "ar.mp4", "en-loop.mp4", "en-small.mp4", "en-tiny.mp4", "en.mp4"]
  );
});

test("Browsers keep a film for a year: a new one has a new address", () => {
  const rule = securityHeaders().find(({ source }) => source === "/films/:path*");
  assert.deepStrictEqual(rule?.headers, [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }]);
});

test("A film is a file, not a page of the site", () => {
  const isPage = new RegExp(`^${config.matcher[0]}$`);
  assert.strictEqual(isPage.test("/films/dukkanak/en.mp4"), false);
  assert.strictEqual(isPage.test("/filmstar"), true, "only the folder is left out");
});

const BUILT = path.join(process.cwd(), ".next", "server");

// A server function on Vercel may hold 250 MB, which a few videos would fill.
test("No server function carries the videos", { skip: !fs.existsSync(BUILT) && "needs npm run build" }, () => {
  // Beside each page and route, the build lists the files it needs to run.
  const lists = fs.readdirSync(BUILT, { recursive: true, encoding: "utf8" }).filter((name) => name.endsWith(".nft.json"));
  assert.ok(lists.length > 0, "the build wrote no lists of files");
  const carriers = lists.filter((name) => {
    const { files } = JSON.parse(fs.readFileSync(path.join(BUILT, name), "utf8")) as { files: string[] };
    return files.some((file) => file.includes("public/films/"));
  });
  assert.deepStrictEqual(carriers, []);
});
