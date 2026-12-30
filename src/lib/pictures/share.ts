/**
 * Server-only: the picture shown when a link to a project is shared.
 *
 * Same idea as the tiles on the site: the project's screen in the dark, in
 * gold, and a circle of light on it that shows the real colours. Everything
 * comes from the content, so a new project gets its picture on the next build.
 */
import fs from "node:fs";
import path from "node:path";
import sharp, { type OverlayOptions } from "sharp";
import { personalBrand } from "@/data/personal";
import type { Locale, Project } from "@/data/types";
import { arDictionary, enDictionary } from "@/i18n";
import { readPicture } from "@/lib/content/pictures";
import { filmLength, hasFilm } from "@/lib/films";
import { commaDash } from "@/lib/utils";
import { goldPicture } from "./night";
import { drawLine, fitTitle } from "./text";

const W = 1200;
const H = 630;
/** Room between the text and the edge. */
const EDGE = 72;
const TEXT_WIDTH = 470;
/** Where the lamp is and what it lights, on an English picture. Arabic is its mirror image. */
const LAMP = { x: 1130, y: -190 };
const LIGHT = { x: 872, y: 318, r: 214 };

/** The colours of the same names in src/app/globals.css. */
const COLOR = {
  obsidian: "#090B0A",
  edge: "#6B6655",
  ivory: "#F4F1E9",
  champagne: "#B7A477",
  bright: "#C8B991",
  metal: "#AD9C71",
  lamplight: "#F1E9D2",
  lampbeam: "#EEDFB8",
  lampwall: "#DED2AE",
  lampwallDim: "#C0AE80",
  stamp: "#5B3F9B",
};

type Mode = "night" | "day";

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
  r: number;
  /** Thickness of a phone's black body. Its height comes from the picture. */
  body?: number;
}

const canvas = (inner: string) =>
  Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${inner}</svg>`);

const roundedBox = ({ x, y, w, h, r }: Box, attributes: string) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" ${attributes}/>`;

/** A picture cut to its box; the parts outside the canvas are cut off. */
async function screen(input: Buffer, box: Box): Promise<OverlayOptions> {
  const inset = box.body ?? 0;
  const inner: Box = { x: box.x + inset, y: box.y + inset, w: box.w - 2 * inset, h: box.h - 2 * inset, r: box.r - inset };
  const image = sharp(input).rotate();
  const { width = 1, height = 1 } = await image.metadata();
  const scale = Math.max(inner.w / width, inner.h / height);
  const [w, h] = [Math.ceil(width * scale), Math.ceil(height * scale)];
  const sized = await image.resize(w, h).toBuffer();
  // Too tall is cut at the bottom, too wide on both sides.
  const cutLeft = Math.floor((w - inner.w) / 2);
  const [left, top] = [Math.max(0, inner.x), Math.max(0, inner.y)];
  const [right, bottom] = [Math.min(W, inner.x + inner.w), Math.min(H, inner.y + inner.h)];
  const part = { left: cutLeft + left - inner.x, top: top - inner.y, width: right - left, height: bottom - top };
  const corners = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${part.width}" height="${part.height}">${roundedBox({ ...inner, x: inner.x - left, y: inner.y - top }, "")}</svg>`
  );
  const cut = await sharp(sized).extract(part).ensureAlpha().composite([{ input: corners, blend: "dest-in" }]).png().toBuffer();
  return { input: cut, left, top };
}

interface Screen {
  src: string;
  box: Box;
}

/** What stands on the wall: the cover, the phone, or both. The cover of a video stands alone, so that all of it is seen. */
async function screensOf({ cover, phone, film }: Project, locale: Locale): Promise<Screen[]> {
  const place = async (picture: NonNullable<Project["cover"]>, box: Omit<Box, "h"> & { h?: number }): Promise<Screen> => {
    const src = (locale === "ar" && picture.imageAr) || picture.image;
    const { width = 1, height = 1 } = await sharp(readPicture(src)).metadata();
    const frame = 2 * (box.body ?? 0);
    const h = box.h ?? Math.round(((box.w - frame) * height) / width) + frame;
    return { src, box: { ...box, h, x: locale === "ar" ? W - box.x - box.w : box.x } };
  };
  if (cover && phone && !film) {
    return Promise.all([
      place(cover, { x: 610, y: 84, w: 470, h: 600, r: 16 }),
      place(phone, { x: 940, y: 190, w: 228, r: 34, body: 7 }),
    ]);
  }
  if (cover) return [await place(cover, { x: 586, y: LIGHT.y - 169, w: 572, h: 338, r: 14 })];
  if (phone) return [await place(phone, { x: LIGHT.x - 141, y: 70, w: 282, r: 42, body: 8 })];
  return [];
}

/** The approval stamp of the project tile, for a project without screens. */
function stamp({ x, y }: { x: number; y: number }, locale: Locale): string {
  const r = 148;
  const { approved } = (locale === "ar" ? arDictionary : enDictionary).projects.approvals;
  const title = drawLine(approved, locale, "display", locale === "ar" ? 29 : 44);
  return `<g transform="translate(${x} ${y}) rotate(${locale === "ar" ? 12 : -12})" fill="none" stroke="${COLOR.stamp}">
      <circle r="${r}" stroke-width="9"/><circle r="${r * 0.86}" stroke-width="3"/>
      <path d="M${-r * 0.2} ${-r * 0.36}l${r * 0.14} ${r * 0.14} ${r * 0.28} ${-r * 0.3}" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/>
      <path transform="translate(${-title.width / 2} ${r * 0.24})" fill="${COLOR.stamp}" stroke="none" d="${title.shape}"/>
      <path d="M${-r * 0.34} ${r * 0.5}h${r * 0.68}" stroke-width="3"/>
    </g>`;
}

/** The play sign of the site's own player (WatchLink), larger, because shared pictures are shown small. */
function playSign({ x, y }: { x: number; y: number }): string {
  return `<g transform="translate(${x} ${y})">
      <circle r="67" fill="#000" opacity=".3"/><circle r="54" fill="${COLOR.champagne}"/>
      <path transform="scale(1.9) translate(-10.3 -12)" fill="${COLOR.obsidian}" d="M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z"/>
    </g>`;
}

/** Drawn a little larger than the canvas, so blurred shapes have no dark edge. */
const BLEED = 60;

function wall(mode: Mode, light: typeof LIGHT, lamp: typeof LAMP): Promise<Buffer> {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W + 2 * BLEED}" height="${H + 2 * BLEED}" viewBox="${-BLEED} ${-BLEED} ${W + 2 * BLEED} ${H + 2 * BLEED}">${wallShapes(mode, light, lamp)}</svg>`;
  return sharp(Buffer.from(svg)).extract({ left: BLEED, top: BLEED, width: W, height: H }).png().toBuffer();
}

function wallShapes(mode: Mode, light: typeof LIGHT, lamp: typeof LAMP): string {
  const all = `x="${-BLEED}" y="${-BLEED}" width="${W + 2 * BLEED}" height="${H + 2 * BLEED}"`;
  if (mode === "day") {
    return `<defs><radialGradient id="g" gradientUnits="userSpaceOnUse" cx="${light.x + (lamp.x - light.x) * 0.3}" cy="${light.y - light.r * 0.5}" r="${light.r * 1.8}">
      <stop stop-color="${COLOR.lamplight}"/><stop offset=".45" stop-color="${COLOR.lampwall}"/><stop offset="1" stop-color="${COLOR.lampwallDim}"/>
    </radialGradient></defs><rect ${all} fill="url(#g)"/>`;
  }
  // The beam just touches the circle on both sides.
  const [dx, dy] = [light.x - lamp.x, light.y - lamp.y];
  const far = Math.hypot(dx, dy);
  const half = Math.asin((light.r * 0.97) / far);
  const angle = Math.atan2(dy, dx);
  const reach = far * Math.cos(half);
  const side = (turn: number) => `${lamp.x + Math.cos(angle + turn) * reach} ${lamp.y + Math.sin(angle + turn) * reach}`;
  const stop = (offset: number, color: string, opacity: number) =>
    `<stop offset="${offset}" stop-color="${color}" stop-opacity="${opacity}"/>`;
  return `<defs>
      <radialGradient id="spill" gradientUnits="userSpaceOnUse" cx="${light.x}" cy="${light.y}" r="${light.r * 3.2}">
        ${stop(0.28, COLOR.bright, 0.2)}${stop(0.48, COLOR.bright, 0.075)}${stop(0.74, COLOR.bright, 0.022)}${stop(1, COLOR.bright, 0)}
      </radialGradient>
      <radialGradient id="beam" gradientUnits="userSpaceOnUse" cx="${lamp.x}" cy="${lamp.y}" r="${far}">
        ${stop(0.3, COLOR.lampbeam, 0.62)}${stop(0.7, COLOR.lampbeam, 0.32)}${stop(1, COLOR.lampbeam, 0.2)}
      </radialGradient>
      <filter id="soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="9"/></filter>
    </defs>
    <rect ${all} fill="${COLOR.obsidian}"/>
    <rect ${all} fill="url(#spill)"/>
    <path d="M${lamp.x} ${lamp.y}L${side(half)}L${side(-half)}Z" fill="url(#beam)" filter="url(#soft)"/>`;
}

/** The two languages share most screens, and the gold version takes a second to make. */
const golden = new Map<string, Promise<Buffer>>();
function gold(src: string): Promise<Buffer> {
  const made = golden.get(src) ?? goldPicture(readPicture(src));
  golden.set(src, made);
  return made;
}

async function scene(mode: Mode, screens: Screen[], light: typeof LIGHT, lamp: typeof LAMP): Promise<Buffer> {
  const shadow = mode === "day" ? 0.42 : 0.7;
  const layers: OverlayOptions[] = [];
  for (const { src, box } of screens) {
    layers.push({
      input: canvas(`<defs><filter id="s" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="22"/></filter></defs>
        ${roundedBox({ ...box, y: box.y + 20 }, `fill="#000" opacity="${shadow}" filter="url(#s)"`)}
        ${box.body ? roundedBox(box, `fill="#000" stroke="${COLOR.edge}" stroke-width="1.5"`) : ""}`),
    });
    layers.push(await screen(mode === "night" ? await gold(src) : readPicture(src), box));
  }
  return sharp(await wall(mode, light, lamp)).composite(layers).removeAlpha().png().toBuffer();
}

/** The ND mark, the project's name, the owner's name, and that there is a video. */
function words(project: Project, locale: Locale): string {
  const rtl = locale === "ar";
  const { lines, size, leading } = fitTitle(project.title[locale], locale, { width: TEXT_WIDTH, height: 270, max: rtl ? 104 : 96 });
  const owner = drawLine(`${personalBrand.name[locale]}${rtl ? "، " : ", "}${commaDash(personalBrand.title[locale], locale).split(/[,،]/)[0]}`, locale, "text", 27);
  const watch = hasFilm(project)
    ? drawLine(`${(rtl ? arDictionary : enDictionary).projects.film.watch} · ${filmLength(project.film.seconds[locale])}`, locale, "display", 28)
    : null;
  const step = size * leading;
  const markHeight = 62;
  // Arabic letters reach further above and below their line.
  const gaps = { mark: 34, owner: rtl ? 26 + size * 0.36 : 30, watch: watch ? 60 : 0 };
  // Letters stand on their line, so the first one is a capital's height below the top.
  const rise = size * (rtl ? 0.98 : 0.74);
  const height = markHeight + gaps.mark + rise + step * (lines.length - 1) + gaps.owner + 27 + gaps.watch;
  const top = (H - height) / 2;
  const at = (width: number) => (rtl ? W - EDGE - width : EDGE);

  const icon = fs.readFileSync(/*turbopackIgnore: true*/ path.join(process.cwd(), "src", "app", "icon.svg"), "utf8");
  const defs = icon.match(/<defs>([\s\S]*?)<\/defs>/)?.[1] ?? "";
  const mark = icon.match(/<g id="mark">[\s\S]*?<\/g>/)?.[0] ?? "";
  const markWidth = markHeight * 1.2;
  const first = top + markHeight + gaps.mark + rise;
  const ownerLine = first + step * (lines.length - 1) + gaps.owner + 24;
  const [from, to] = rtl ? [W - EDGE, W - EDGE - TEXT_WIDTH] : [EDGE, EDGE + TEXT_WIDTH];

  return `<defs>${defs}</defs>
    <svg x="${at(markWidth)}" y="${top}" width="${markWidth}" height="${markHeight}" viewBox="8 12 48 40">${mark}</svg>
    ${lines
      .map(({ shape, width }, i) => {
        const x = at(width);
        // The metal shines on the side of the lamp.
        return `<defs><linearGradient id="metal${i}" gradientUnits="userSpaceOnUse" x1="${from - x}" y1="0" x2="${to - x}" y2="${-size}">
            <stop stop-color="${COLOR.metal}"/><stop offset=".55" stop-color="${COLOR.bright}"/><stop offset="1" stop-color="${COLOR.lamplight}"/>
          </linearGradient></defs>
          <path transform="translate(${x} ${first + step * i})" fill="url(#metal${i})" d="${shape}"/>`;
      })
      .join("")}
    <path transform="translate(${at(owner.width)} ${ownerLine})" fill="${COLOR.ivory}" d="${owner.shape}"/>
    ${watch ? `<path transform="translate(${at(watch.width)} ${ownerLine + gaps.watch})" fill="${COLOR.bright}" d="${watch.shape}"/>` : ""}`;
}

export async function sharePicture(project: Project, locale: Locale): Promise<Buffer> {
  const flip = <T extends { x: number }>(point: T): T => (locale === "ar" ? { ...point, x: W - point.x } : point);
  const [light, lamp] = [flip(LIGHT), flip(LAMP)];
  const screens = await screensOf(project, locale);
  const [night, day] = await Promise.all([scene("night", screens, light, lamp), scene("day", screens, light, lamp)]);
  const circle = canvas(`<defs><radialGradient id="c" gradientUnits="userSpaceOnUse" cx="${light.x}" cy="${light.y}" r="${light.r}">
      <stop offset="${1 - 7 / light.r}" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/>
    </radialGradient></defs><circle cx="${light.x}" cy="${light.y}" r="${light.r}" fill="url(#c)"/>`);
  const lit = await sharp(day).ensureAlpha().composite([{ input: circle, blend: "dest-in" }]).png().toBuffer();
  const drawing = hasFilm(project)
    ? playSign(light)
    : screens.length === 0 && project.diagram === "approvals"
      ? stamp(light, locale)
      : "";
  return sharp(night)
    .composite([{ input: lit }, { input: canvas(drawing + words(project, locale)) }])
    .jpeg({ quality: 86, chromaSubsampling: "4:4:4", mozjpeg: true })
    .toBuffer();
}
