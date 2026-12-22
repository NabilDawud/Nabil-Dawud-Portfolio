import test from "node:test";
import assert from "node:assert";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import sharp from "sharp";
import { listPictures, checkPicture, MAX_PICTURE_BYTES } from "@/lib/content/pictures";
import { goldPicture } from "@/lib/pictures/night";
import { nightUrl } from "@/lib/pictures/urls";
import { PORTRAIT_VARIANTS, portraitVariant } from "@/lib/pictures/portrait";
import { profile } from "@/data/profile";

const PUBLIC = path.join(process.cwd(), "public");

test("Every picture named in the content exists, is an allowed type and is not too large", () => {
  const pictures = listPictures();
  assert.ok(pictures.length > 0);
  for (const p of pictures) {
    assert.deepStrictEqual(checkPicture(p.src), [], `${p.owner}: ${p.src}`);
  }
});

test("checkPicture explains what is wrong with a bad upload", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "pictures-"));
  fs.mkdirSync(path.join(dir, "assets"));
  fs.writeFileSync(path.join(dir, "assets/big.png"), Buffer.alloc(MAX_PICTURE_BYTES + 1));
  fs.writeFileSync(path.join(dir, "assets/ok.webp"), Buffer.alloc(10));
  fs.writeFileSync(path.join(dir, "assets/doc.pdf"), Buffer.alloc(10));

  assert.deepStrictEqual(checkPicture("/assets/ok.webp", dir), []);
  assert.match(checkPicture("/assets/big.png", dir)[0], /larger than 4 MB/);
  assert.match(checkPicture("/assets/missing.png", dir)[0], /does not exist/);
  assert.match(checkPicture("/assets/doc.pdf", dir)[0], /must be a PNG, JPG, WebP or AVIF/);
  assert.match(checkPicture("/assets/../../etc/passwd.png", dir)[0], /must be inside \/assets/);
});

test("The gold version keeps the size and turns a white page dark", async () => {
  // White page, black text block, blue panel
  const src = await sharp({ create: { width: 400, height: 240, channels: 3, background: "#ffffff" } })
    .composite([
      { input: await sharp({ create: { width: 100, height: 20, channels: 3, background: "#111111" } }).png().toBuffer(), left: 20, top: 20 },
      { input: await sharp({ create: { width: 160, height: 100, channels: 3, background: "#1238c8" } }).png().toBuffer(), left: 200, top: 100 },
    ])
    .png()
    .toBuffer();
  const { data, info } = await sharp(await goldPicture(src)).raw().toBuffer({ resolveWithObject: true });
  assert.strictEqual(info.width, 400);
  assert.strictEqual(info.height, 240);
  const at = (x: number, y: number) => {
    const i = (y * info.width + x) * info.channels;
    return [data[i], data[i + 1], data[i + 2]];
  };
  const [paper, ink, panel] = [at(360, 30), at(70, 30), at(280, 150)];
  assert.ok(Math.max(...paper) < 30, `paper is dark, got ${paper}`);
  assert.ok(ink[0] > 120 && ink[0] > ink[2], `text is gold, got ${ink}`);
  assert.ok(panel[0] > paper[0] && panel[0] < 90, `a coloured panel stays calm, got ${panel}`);
});

test("The portrait is drawn with words, only where the person is", async () => {
  assert.deepStrictEqual([...PORTRAIT_VARIANTS].sort(), ["ar", "ar-phone", "en", "en-phone", "shadow"]);
  const { data, info } = await sharp(await portraitVariant("en-phone")).raw().toBuffer({ resolveWithObject: true });
  const alpha = (u: number, v: number) => {
    // Average over a small area: letters have gaps
    let sum = 0;
    let n = 0;
    for (let dy = -12; dy <= 12; dy++)
      for (let dx = -12; dx <= 12; dx++) {
        const x = Math.round(u * info.width) + dx;
        const y = Math.round(v * info.width) + dy;
        sum += data[(y * info.width + x) * info.channels + 3];
        n++;
      }
    return sum / n;
  };
  assert.ok(alpha(0.494, 0.25) > 60, "the face is drawn");
  assert.ok(alpha(0.05, 0.05) < 2, "the background is empty");
});

test("The portrait has a transparent background and a description in both languages", async () => {
  assert.ok(profile.portrait.alt.en.length > 0);
  assert.ok(profile.portrait.alt.ar.length > 0);
  const meta = await sharp(path.join(PUBLIC, profile.portrait.image)).metadata();
  assert.strictEqual(meta.hasAlpha, true);
});

test("nightUrl points at the static gold route", () => {
  assert.strictEqual(nightUrl("/assets/projects/x/cover/image.png"), "/api/pictures/night/assets/projects/x/cover/image.png");
});
