/**
 * Makes every picture that carries the ND mark from src/app/icon.svg:
 * favicon.ico, apple-icon.png, and the pictures shown when a link is shared.
 *
 *   npm run dev            (in another terminal)
 *   npm run brand:pictures [-- http://localhost:3000]
 */
import fs from "node:fs";
import puppeteer from "puppeteer-core";
import sharp from "sharp";
import { personalBrand } from "../src/data/personal";
import { commaDash } from "../src/lib/utils";
import { resolveChromePath } from "../tests/support/browser-env.mjs";

const base = process.argv[2] ?? "http://localhost:3000";
const icon = fs.readFileSync("src/app/icon.svg", "utf8");
const TILE = /<rect id="tile"[^>]*\/>/;
const obsidian = icon.match(TILE)![0].match(/fill="(#[0-9A-F]{6})"/i)![1];

/** The mark alone, cropped to its edges. */
const mark = icon.replace(TILE, "").replace('viewBox="0 0 64 64"', 'viewBox="8 12 48 40"');

const png = (svg: string, size: number) =>
  sharp(Buffer.from(svg), { density: (72 * size) / 64 }).resize(size, size).png().toBuffer();

/** An .ico file is a small table followed by the PNG files. */
async function ico(sizes: number[]) {
  const images = await Promise.all(sizes.map((size) => png(icon, size)));
  const table = Buffer.alloc(6 + 16 * sizes.length);
  table.writeUInt16LE(1, 2);
  table.writeUInt16LE(sizes.length, 4);
  let offset = table.length;
  images.forEach((image, i) => {
    const at = 6 + 16 * i;
    table.writeUInt8(sizes[i], at);
    table.writeUInt8(sizes[i], at + 1);
    table.writeUInt16LE(1, at + 4);
    table.writeUInt16LE(32, at + 6);
    table.writeUInt32LE(image.length, at + 8);
    table.writeUInt32LE(offset, at + 12);
    offset += image.length;
  });
  return Buffer.concat([table, ...images]);
}

/** Phones cut their own corners, so this one is a full square with more room around the mark. */
const appleIcon = icon
  .replace(TILE, `<rect x="-20" y="-20" width="104" height="104" fill="${obsidian}"/>`)
  .replace('viewBox="0 0 64 64"', 'viewBox="-6 -6 76 76"');

async function main() {
  fs.writeFileSync("src/app/favicon.ico", await ico([16, 32, 48]));
  fs.writeFileSync("src/app/apple-icon.png", await sharp(await png(appleIcon, 180)).removeAlpha().png().toBuffer());

  // The shared picture is the home page's own light and portrait, with the name in place of the headline.
  const browser = await puppeteer.launch({ executablePath: resolveChromePath(), args: ["--no-sandbox"] });
  try {
    for (const locale of ["en", "ar"] as const) {
      const page = await browser.newPage();
      await page.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]);
      await page.setViewport({ width: 1200, height: 630 });
      await page.goto(locale === "ar" ? `${base}/ar` : base, { waitUntil: "load", timeout: 60_000 });
      await page.addStyleTag({
        content: `
          /* Without this the picture can catch the old layout, one frame before the new one. */
        * { transition: none !important; }
        header, nextjs-portal { display: none !important; }
          .hero { margin-top: 0 !important; }
          .spot { --hh: 630px !important; --pw: 610px !important; --oy: -170px !important; }
          [dir="ltr"] .spot { --pl: 566px !important; }
          [dir="rtl"] .spot { --pl: 24px !important; }
          .hero-metal { padding: 0 72px !important; }
          .hero-copy { gap: 0 !important; }
          .hero-copy svg { width: 92px; height: auto; margin-bottom: 44px; }
          .hero-copy .hero-title { font-size: 104px !important; line-height: 0.98; max-width: none !important; }
          [dir="rtl"] .hero-copy .hero-title { font-size: 112px !important; line-height: 1.3; }
          .hero-copy .role { font-size: 29px; line-height: 1.4; margin-top: 26px; max-width: none; white-space: nowrap; color: var(--color-ivory); }
          [dir="rtl"] .hero-copy .role { margin-top: 14px; }
        `,
      });
      await page.evaluate(
        (svg, name, role) => {
          const copy = document.querySelector(".hero-copy")!;
          const title = copy.querySelector("h1")!;
          title.textContent = name;
          const line = document.createElement("p");
          line.className = "role";
          line.textContent = role;
          copy.replaceChildren(title, line);
          copy.insertAdjacentHTML("afterbegin", svg);
        },
        mark,
        personalBrand.name[locale],
        commaDash(personalBrand.title[locale], locale),
      );
      await page.evaluate(async () => {
        await document.fonts.ready;
        await Promise.all([...document.querySelectorAll<HTMLImageElement>(".stage img")].map((image) => image.decode()));
        window.scrollTo(0, 0);
        await new Promise((done) => setTimeout(done, 400));
      });
      const shot = await page.screenshot();
      await sharp(shot).jpeg({ quality: 88, chromaSubsampling: "4:4:4", mozjpeg: true }).toFile(`public/assets/images/share-${locale}.jpg`);
      await page.close();
    }
  } finally {
    await browser.close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
