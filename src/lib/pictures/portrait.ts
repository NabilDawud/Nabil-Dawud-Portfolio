/**
 * Server-only: the portrait as it looks in the dark, drawn with the names of
 * the owner's projects and skills, and the shadow it throws on the wall.
 *
 * The words come from ready-made sheets in src/assets/portrait (white text on
 * black), so the build needs no fonts. They are bent along the shape of the
 * person and get heavier and brighter where the photo is lighter. Fine words
 * are used on the face, larger ones on the clothes.
 */
import path from "node:path";
import sharp from "sharp";
import { profile } from "@/data/profile";
import { readPicture } from "@/lib/content/pictures";

export const PORTRAIT_VARIANTS = ["en", "ar", "en-phone", "ar-phone", "shadow"] as const;
export type PortraitVariant = (typeof PORTRAIT_VARIANTS)[number];

const SHEETS = path.join(process.cwd(), "src", "assets", "portrait");
/** Extra words around the sheet, so bending never runs out of text. */
const PAD = 120;
/** The measurements below are for a portrait this wide. */
const UNIT = 1147;

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

async function blurred(values: Float32Array, w: number, h: number, sigma: number): Promise<Float32Array> {
  const bytes = Buffer.from(Uint8Array.from(values, (v) => Math.round(clamp(v) * 255)));
  const out = await sharp(bytes, { raw: { width: w, height: h, channels: 1 } })
    .blur(sigma)
    .extractChannel(0)
    .raw()
    .toBuffer();
  return Float32Array.from(out, (v) => v / 255);
}

interface Sheet {
  data: Buffer;
  w: number;
  h: number;
}

async function loadSheet(name: string): Promise<Sheet> {
  const { data, info } = await sharp(path.join(/*turbopackIgnore: true*/ SHEETS, `${name}.webp`))
    .extractChannel(0)
    .raw()
    .toBuffer({ resolveWithObject: true });
  return { data, w: info.width, h: info.height };
}

/** Sheet brightness (0 to 1) between pixels. */
function sample({ data, w, h }: Sheet, x: number, y: number): number {
  const cx = Math.max(0, Math.min(w - 2, x));
  const cy = Math.max(0, Math.min(h - 2, y));
  const [x0, y0] = [Math.floor(cx), Math.floor(cy)];
  const [u, v] = [cx - x0, cy - y0];
  const a = y0 * w + x0;
  const b = a + w;
  return ((data[a] * (1 - u) + data[a + 1] * u) * (1 - v) + (data[b] * (1 - u) + data[b + 1] * u) * v) / 255;
}

async function drawWithWords(source: Buffer, locale: "en" | "ar", phone: boolean): Promise<Buffer> {
  const w = phone ? 874 : 1696;
  const { data: rgba, info } = await sharp(source)
    .rotate()
    .resize({ width: w })
    .ensureAlpha()
    .toColourspace("srgb")
    .raw()
    .toBuffer({ resolveWithObject: true });
  const h = info.height;
  const n = w * h;
  const scale = w / 1696;
  const unit = UNIT / w;

  const alpha = new Float32Array(n);
  const grey = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    alpha[i] = rgba[i * 4 + 3] / 255;
    grey[i] = ((0.3 * rgba[i * 4] + 0.59 * rgba[i * 4 + 1] + 0.11 * rgba[i * 4 + 2]) / 255) * alpha[i];
  }

  const sheet = `${locale}${phone ? "-phone" : ""}`;
  const [soft, form, edge, body, face] = await Promise.all([
    blurred(grey, w, h, 1.3 * scale + 0.3),
    blurred(grey, w, h, 24 * scale),
    blurred(alpha, w, h, 11 * scale),
    loadSheet(`${sheet}-body`),
    loadSheet(`${sheet}-face`),
  ]);

  // The lamp is on the far side of the text, so the bright rim swaps sides in Arabic.
  const rimX = locale === "ar" ? -0.72 : 0.72;
  const rimY = -0.69;
  const underFace = phone ? 0.6 : 0.5;
  const underBody = phone ? 0.3 : 0.26;

  const out = Buffer.alloc(n * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (alpha[i] < 0.02) continue;
      const [ux, uy] = [x * unit, y * unit];
      // Head: the top of the picture, plus the skin of the neck below it
      const head =
        uy < 412 || (uy < 505 && ux > 452 && ux < 688 && rgba[i * 4] > rgba[i * 4 + 2] + 14);
      const v = clamp((soft[i] - 0.02) / 0.86);
      const tone = Math.pow(v, head ? 0.85 : 0.6);
      const bend = head ? 26 : 52;
      const slope = form[Math.min(n - 1, i + 3)] - form[Math.max(0, i - 3)];
      const ink = sample(head ? face : body, x + PAD + slope * bend * 3, y + PAD + form[i] * bend * scale * 1.6);
      const weight = 0.62 - 0.36 * tone;
      const letter = smooth(weight - 0.2, weight + 0.2, ink);
      const ex = edge[Math.max(0, i - 2)] - edge[Math.min(n - 1, i + 2)];
      const ey = edge[Math.max(0, i - 2 * w)] - edge[Math.min(n - 1, i + 2 * w)];
      const rim = clamp((ex * rimX + ey * rimY) * 9 * scale) * 0.45;
      const glow = head
        ? clamp(0.1 + 0.95 * Math.pow(v, 1.05) + rim)
        : clamp(0.22 + 0.84 * Math.pow(v, 0.78) + rim);
      const under = head ? underFace : underBody;
      const a =
        clamp(letter * glow + (1 - letter) * under * (Math.pow(v, 0.95) + rim * 0.7)) *
        smooth(0.3, 0.9, alpha[i]);
      const warm = clamp(tone * 0.9 + rim);
      out[i * 4] = Math.round(176 + 66 * warm);
      out[i * 4 + 1] = Math.round(150 + 78 * warm);
      out[i * 4 + 2] = Math.round(102 + 90 * warm);
      out[i * 4 + 3] = Math.round(a * 255);
    }
  }
  return sharp(out, { raw: { width: w, height: h, channels: 4 } })
    .webp({ quality: 62, alphaQuality: 62, effort: 5 })
    .toBuffer();
}

async function shadow(source: Buffer): Promise<Buffer> {
  const { data, info } = await sharp(source)
    .rotate()
    .resize({ width: 287 })
    .ensureAlpha()
    .extractChannel(3)
    .blur(4.5)
    .raw()
    .toBuffer({ resolveWithObject: true });
  const out = Buffer.alloc(info.width * info.height * 4);
  for (let i = 0; i < info.width * info.height; i++) {
    out[i * 4] = 30;
    out[i * 4 + 1] = 24;
    out[i * 4 + 2] = 12;
    out[i * 4 + 3] = data[i];
  }
  return sharp(out, { raw: { width: info.width, height: info.height, channels: 4 } })
    .webp({ quality: 60, alphaQuality: 70 })
    .toBuffer();
}

export async function portraitVariant(variant: PortraitVariant): Promise<Buffer> {
  const source = readPicture(profile.portrait.image);
  if (variant === "shadow") return shadow(source);
  const [locale, size] = variant.split("-") as ["en" | "ar", "phone" | undefined];
  return drawWithWords(source, locale, size === "phone");
}
