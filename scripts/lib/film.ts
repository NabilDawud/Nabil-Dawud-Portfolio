/**
 * Puts a finished video on the site: web versions of the film and of its
 * silent loop in both languages, the covers, and the `film` field.
 *
 * Nothing on the site changes until every file is made and checked.
 */
import { spawn } from "node:child_process";
import crypto from "node:crypto";
import { once } from "node:events";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import type { Locale, Project, ProjectFilm, ProjectPicture } from "@/data/types";
import { FILM_FILES } from "@/lib/content/films";
import { readFilm } from "./mp4";

export interface PrepareFilmOptions {
  /** The site's folder. */
  root?: string;
  /** Path of the ffmpeg program; looked for when left out. */
  ffmpeg?: string;
  /** YYYY-MM-DD */
  today?: string;
  log?: (line: string) => void;
}

export interface PreparedFilm {
  files: { name: string; bytes: number }[];
  /** Languages without a YouTube link. */
  missingLinks: Locale[];
}

/** Chosen by eye on the first three videos: text stays as sharp as in the original. */
const VERSIONS = [
  { size: "", from: "film", height: 1080, args: ["-crf", "23", "-c:a", "aac", "-b:a", "128k"] },
  { size: "-small", from: "film", height: 720, args: ["-crf", "25", "-c:a", "aac", "-b:a", "96k"] },
  // For a line of 400 kbit/s, so with a strict limit: picture and sound together stay under 350, and a busy scene may
  // borrow no more than such a line brings while the film gets ready.
  // One channel saves half of the sound. `pan` takes the middle of both sides; `-ac 1` would add them up, too loud.
  {
    size: "-tiny",
    from: "film",
    height: 480,
    args: [
      ...["-crf", "26", "-maxrate", "300k", "-bufsize", "900k"],
      ...["-af", "pan=mono|c0=0.5*FL+0.5*FR", "-c:a", "aac", "-b:a", "48k"],
    ],
  },
  { size: "-loop", from: "loop", height: 720, args: ["-crf", "27", "-an"] },
] as const;

/** Names in a video's folder: `<name>.mp4` is the Arabic film. */
function sources(folder: string) {
  const name = path.basename(path.resolve(folder));
  return {
    film: { ar: `${name}.mp4`, en: `${name}-en.mp4` },
    loop: { ar: `${name}-loop.mp4`, en: `${name}-loop-en.mp4` },
    cover: { ar: "covers/cover-ar.webp", en: "covers/cover-en.webp" },
  };
}

/** FFMPEG_PATH, an installed ffmpeg, or the one that comes with Remotion. */
function findFfmpeg(folder: string): string | undefined {
  const places = process.env.FFMPEG_PATH
    ? [process.env.FFMPEG_PATH]
    : (process.env.PATH ?? "").split(path.delimiter).map((dir) => path.join(dir, "ffmpeg"));
  for (let dir = path.resolve(folder); ; dir = path.dirname(dir)) {
    const remotion = path.join(dir, "node_modules", "@remotion");
    if (fs.existsSync(remotion)) {
      const packages = fs.readdirSync(remotion).filter((name) => name.startsWith("compositor-"));
      places.push(...packages.map((name) => path.join(remotion, name, "ffmpeg")));
    }
    if (dir === path.dirname(dir)) break;
  }
  return places.find((file) => fs.existsSync(file));
}

async function runFfmpeg(ffmpeg: string, args: string[]): Promise<void> {
  // Remotion's ffmpeg has its libraries beside it.
  const libraries = [path.dirname(ffmpeg), process.env.LD_LIBRARY_PATH].filter(Boolean).join(path.delimiter);
  const child = spawn(ffmpeg, ["-v", "error", "-y", ...args], {
    env: { ...process.env, LD_LIBRARY_PATH: libraries },
    stdio: ["ignore", "ignore", "pipe"],
  });
  try {
    // Takes minutes, so the computer stays usable meanwhile.
    if (child.pid) os.setPriority(child.pid, os.constants.priority.PRIORITY_LOW);
  } catch {
    // It has already finished.
  }
  let said = "";
  child.stderr.on("data", (chunk) => (said += chunk));
  const [code] = await once(child, "close");
  if (code !== 0) throw new Error(`ffmpeg could not make ${path.basename(args.at(-1)!)}: ${said.trim().slice(-500)}`);
}

/** What is wrong with a finished file; empty when it is fine. */
function problems(name: string, file: string, sourceSeconds: number): string[] {
  const film = readFilm(file);
  const wantsSound = !name.includes("-loop");
  return [
    film.sound !== wantsSound && `${name} came out ${film.sound ? "with" : "without"} sound`,
    !film.startsFast && `${name} would have to load to the end before it starts`,
    Math.abs(film.seconds - sourceSeconds) > 1 && `${name} is ${film.seconds.toFixed(1)} seconds long, not ${sourceSeconds.toFixed(1)}`,
  ].filter((issue) => issue !== false);
}

/** `cover` and `film` in the order the dashboard writes them. */
function withFilm(project: Record<string, unknown>, cover: ProjectPicture, film: ProjectFilm) {
  const media = { cover, ...(project.phone ? { phone: project.phone } : {}), film };
  const others = Object.entries(project).filter(([key]) => !(key in media));
  const at = others.findIndex(([key]) => key === "diagram") + 1;
  return Object.fromEntries([...others.slice(0, at), ...Object.entries(media), ...others.slice(at)]);
}

export async function prepareFilm(
  slug: string,
  folder: string,
  { root = process.cwd(), ffmpeg, today = new Date().toISOString().slice(0, 10), log = () => {} }: PrepareFilmOptions = {}
): Promise<PreparedFilm> {
  const contentDir = path.join(root, "content", "projects");
  const contentFile = path.join(contentDir, `${slug}.json`);
  if (!fs.existsSync(contentFile)) {
    const known = fs.readdirSync(contentDir).map((name) => path.basename(name, ".json"));
    throw new Error(`There is no project "${slug}". The projects are: ${known.join(", ")}`);
  }

  const { film, loop, cover } = sources(folder);
  const inFolder = (name: string) => path.join(folder, name);
  const missing = [film.ar, film.en, loop.ar, loop.en, cover.ar].filter((name) => !fs.existsSync(inFolder(name)));
  if (missing.length > 0) throw new Error(`${folder} has no ${missing.join(", ")}`);

  const program = ffmpeg ?? findFfmpeg(folder);
  if (!program || !fs.existsSync(program)) {
    throw new Error("ffmpeg was not found. Install it, or set FFMPEG_PATH to where it is.");
  }

  const work = fs.mkdtempSync(path.join(os.tmpdir(), "film-"));
  try {
    const issues: string[] = [];
    for (const { size, from, height, args } of VERSIONS) {
      for (const locale of ["ar", "en"] as const) {
        const name = `${locale}${size}.mp4`;
        const source = inFolder({ film, loop }[from][locale]);
        log(`Making ${name} …`);
        await runFfmpeg(program, [
          ...["-i", source, "-vf", `scale=-2:${height}:flags=lanczos`],
          // Without the threshold, every picture comes 50 ms after its sound.
          ...["-r", "30", "-frame_drop_threshold", "0.25"],
          ...["-c:v", "libx264", "-preset", "slow", "-pix_fmt", "yuv420p", ...args],
          ...["-movflags", "+faststart", path.join(work, name)],
        ]);
        issues.push(...problems(name, path.join(work, name), readFilm(source).seconds));
      }
    }
    if (issues.length > 0) throw new Error(issues.join("; "));

    const hash = crypto.createHash("sha256");
    for (const name of FILM_FILES) hash.update(fs.readFileSync(path.join(work, name)));
    const version = hash.digest("hex").slice(0, 8);

    const filmsDir = path.join(root, "public", "films", slug);
    fs.mkdirSync(filmsDir, { recursive: true });
    for (const name of FILM_FILES) fs.copyFileSync(path.join(work, name), path.join(filmsDir, name));

    const pictures = `/assets/projects/${slug}/cover`;
    const saveCover = (from: string, to: string) => {
      fs.mkdirSync(path.join(root, "public", pictures), { recursive: true });
      fs.copyFileSync(inFolder(from), path.join(root, "public", pictures, to));
      return `${pictures}/${to}`;
    };
    // One cover means the app itself has one language: both pages show it.
    const images = fs.existsSync(inFolder(cover.en))
      ? { image: saveCover(cover.en, "image.webp"), imageAr: saveCover(cover.ar, "imageAr.webp") }
      : { image: saveCover(cover.ar, "image.webp") };

    const project = JSON.parse(fs.readFileSync(contentFile, "utf8")) as Partial<Project>;
    const { alt = { en: "", ar: "" }, light } = project.cover ?? {};
    const length = (locale: Locale) => Math.round(readFilm(path.join(work, `${locale}.mp4`)).seconds);
    const youtube = project.film?.youtube ?? {};
    const next = withFilm(
      { ...project },
      { ...images, alt, ...(light ? { light } : {}) },
      {
        youtube,
        seconds: { en: length("en"), ar: length("ar") },
        date: project.film?.version === version ? project.film.date : today,
        version,
      }
    );
    fs.writeFileSync(contentFile, `${JSON.stringify(next, null, 2)}\n`);

    return {
      files: FILM_FILES.map((name) => ({ name, bytes: fs.statSync(path.join(filmsDir, name)).size })),
      missingLinks: (["en", "ar"] as const).filter((locale) => !youtube[locale]),
    };
  } finally {
    fs.rmSync(work, { recursive: true, force: true });
  }
}
