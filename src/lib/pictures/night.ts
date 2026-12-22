/**
 * Server-only: the gold "night" version of a screenshot.
 *
 * Light and dark are swapped and mapped to gold, so a white page becomes a
 * dark one with gold text. Strongly coloured areas (headers, banners, buttons)
 * would turn into large bright blocks, so they are found first and kept as a
 * calm dim gold instead. Photos would look like negatives, so they keep their
 * own light and dark.
 */
import sharp from "sharp";

const MAX_WIDTH = 1240;
/** Lighter than this counts as the page itself. */
const PAGE = 0.965;
/** Pictures with less strong colour than this have no panels to protect. */
const MIN_COLOUR = 0.05;
/** In a photo neighbouring pixels differ; app screens are at least 0.8 flat. */
const PHOTO_FLATNESS = 0.6;

/**
 * Grow (value 1) or shrink (value 0) the marked area by `r` pixels in both
 * directions. Two linear passes per axis, so the cost does not depend on `r`.
 */
function spread(mask: Uint8Array, w: number, h: number, r: number, value: 0 | 1): Uint8Array {
  const pass = (src: Uint8Array, lines: number, len: number, step: number, lineStep: number) => {
    const out = new Uint8Array(src.length);
    for (let line = 0; line < lines; line++) {
      const base = line * lineStep;
      let last = -Infinity;
      for (let i = 0; i < len; i++) {
        if (src[base + i * step] === value) last = i;
        if (i - last <= r) out[base + i * step] = 1;
      }
      last = Infinity;
      for (let i = len - 1; i >= 0; i--) {
        if (src[base + i * step] === value) last = i;
        if (last - i <= r) out[base + i * step] = 1;
      }
    }
    if (value === 0) for (let i = 0; i < out.length; i++) out[i] = out[i] ? 0 : 1;
    return out;
  };
  return pass(pass(mask, h, w, 1, w), w, h, w, 1);
}

/** Marks the photos: large filled rectangles on the page with little flat colour. */
function findPhotos(light: Float32Array, w: number, h: number): Uint8Array {
  const n = w * h;
  const seen = new Uint8Array(n);
  const photos = new Uint8Array(n);
  const stack: number[] = [];
  for (let start = 0; start < n; start++) {
    if (seen[start] || light[start] > PAGE) continue;
    let [left, right, top, bottom, size, flat] = [w, 0, h, 0, 0, 0];
    seen[start] = 1;
    stack.push(start);
    while (stack.length > 0) {
      const i = stack.pop() as number;
      const x = i % w;
      const y = (i - x) / w;
      size++;
      if (x < left) left = x;
      if (x > right) right = x;
      if (y < top) top = y;
      if (y > bottom) bottom = y;
      if (x > 0 && Math.abs(light[i] - light[i - 1]) < 0.006) flat++;
      const around = [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w];
      for (const j of around) {
        if (j >= 0 && j < n && !seen[j] && light[j] <= PAGE) {
          seen[j] = 1;
          stack.push(j);
        }
      }
    }
    const width = right - left + 1;
    const height = bottom - top + 1;
    const large = width > w * 0.12 && height > Math.min(w * 0.12, 60);
    if (large && size > width * height * 0.6 && flat / size < PHOTO_FLATNESS) {
      for (let y = top; y <= bottom; y++) photos.fill(1, y * w + left, y * w + right + 1);
    }
  }
  return photos;
}

export async function goldPicture(input: Buffer): Promise<Buffer> {
  const { data, info } = await sharp(input)
    .rotate()
    .resize({ width: MAX_WIDTH, withoutEnlargement: true })
    .flatten({ background: "#ffffff" })
    .removeAlpha()
    .toColourspace("srgb")
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width: w, height: h, channels } = info;
  const n = w * h;

  const light = new Float32Array(n);
  let panel: Uint8Array = new Uint8Array(n);
  let coloured = 0;
  for (let i = 0; i < n; i++) {
    const [r, g, b] = [data[i * channels], data[i * channels + 1], data[i * channels + 2]];
    light[i] = (0.3 * r + 0.59 * g + 0.11 * b) / 255;
    if (Math.max(r, g, b) - Math.min(r, g, b) > 62 && light[i] < 0.6) panel[i] = 1;
    coloured += panel[i];
  }

  const photos = findPhotos(light, w, h);
  // Hardly any colour: a poster of screens or a plain page. Soft shadows would
  // glow around the edges, so light greys are dropped too.
  const plain = coloured / n < MIN_COLOUR;
  for (let i = 0; i < n; i++) if (photos[i]) panel[i] = 0;
  if (plain) {
    panel = new Uint8Array(n);
  } else {
    panel = spread(spread(panel, w, h, 9, 0), w, h, 9, 1); // drop small coloured details
    panel = spread(spread(panel, w, h, 15, 1), w, h, 15, 0); // close the text inside panels
  }
  const soft = await sharp(Buffer.from(panel.map((v) => v * 255)), { raw: { width: w, height: h, channels: 1 } })
    .blur(0.8)
    .extractChannel(0)
    .raw()
    .toBuffer();

  const black = plain ? 0.3 : 0.05;
  const gamma = plain ? 0.72 : 0.85;
  const out = Buffer.alloc(n * 3);
  for (let i = 0; i < n; i++) {
    const a = soft[i] / 255;
    const ink = Math.pow(Math.max(0, 1 - light[i] - black) / (1 - black), gamma) * 0.84;
    const calm = 0.15 + Math.max(0, light[i] - 0.44) * 1.2;
    const t = photos[i] ? Math.pow(light[i], 1.25) * 0.6 : Math.min(0.86, ink * (1 - a) + calm * a);
    // From the site's obsidian to its bright champagne
    out[i * 3] = Math.round(9 + t * 200);
    out[i * 3 + 1] = Math.round(11 + t * 180);
    out[i * 3 + 2] = Math.round(10 + t * 138);
  }
  return sharp(out, { raw: { width: w, height: h, channels: 3 } }).webp({ quality: 80 }).toBuffer();
}
