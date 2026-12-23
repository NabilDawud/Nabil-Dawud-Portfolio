import test from "node:test";
import assert from "node:assert";
import sharp from "sharp";
import { getAllProjects } from "@/lib/content/projects";
import { sharePicture } from "@/lib/pictures/share";
import { drawLine, fitTitle, pieces, visualOrder } from "@/lib/pictures/text";

// Needs a running site: TEST_BASE_URL=http://localhost:3000
const base = process.env.TEST_BASE_URL ?? "http://localhost:3000";
const projects = getAllProjects();

const seen = (text: string, rtl: boolean) =>
  visualOrder(pieces(text, rtl), rtl).map((part) => (part.gap ? " " : "") + part.text).join("");

test("Words are placed in the order a reader of the language sees them", () => {
  assert.strictEqual(seen("Apartment Maintenance", false), "Apartment Maintenance");
  assert.strictEqual(seen("سوق صيانة الشقق", true), "الشقق صيانة سوق");
  assert.strictEqual(seen("نظام Masar ERP للمنظمات", true), "للمنظمات Masar ERP نظام");
  assert.strictEqual(seen("مبني بـLaravel", true), "Laravelبـ مبني");
  assert.strictEqual(seen("The دكّانك shop", false), "The دكّانك shop");
});

test("Arabic letters are joined, and every letter of a title is in the fonts", () => {
  const apart = [..."مشوار"].reduce((sum, letter) => sum + drawLine(letter, "ar", "display", 100).width, 0);
  assert.ok(drawLine("مشوار", "ar", "display", 100).width < apart * 0.95);
  // A letter without a shape is drawn as an empty box, the same for every such letter.
  const box = drawLine("\u4E2D", "en", "display", 100).shape;
  for (const { title } of projects) {
    for (const locale of ["en", "ar"] as const) {
      for (const letter of title[locale].replace(/[\s\u064B-\u0652]/g, "")) {
        assert.notStrictEqual(drawLine(letter, locale, "display", 100).shape, box, `${letter} in ${title[locale]}`);
      }
    }
  }
});

test("A long title gets smaller instead of leaving its box", () => {
  const box = { width: 470, height: 270, max: 96 };
  const short = fitTitle("Orbit", "en", box);
  const long = fitTitle("Humanitarian Operations Management Platform", "en", box);
  assert.strictEqual(short.size, 96);
  assert.ok(long.size < 96);
  for (const line of long.lines) assert.ok(line.width <= box.width);
  assert.ok(long.lines.length * long.size * long.leading <= box.height);
});

test("A project without any picture still gets one to share", async () => {
  const bare = { ...projects[0], cover: undefined, phone: undefined, diagram: null };
  const { width, height, format } = await sharp(await sharePicture(bare, "ar")).metadata();
  assert.deepStrictEqual({ width, height, format }, { width: 1200, height: 630, format: "jpeg" });
});

test("Every project link shows its own picture, in each language", async () => {
  const pictures = new Set<string>();
  for (const { slug } of projects) {
    for (const locale of ["en", "ar"] as const) {
      const page = `${locale === "ar" ? "/ar" : ""}/projects/${slug}`;
      const html = await (await fetch(base + page)).text();
      const tag = (name: string) => html.match(new RegExp(`<meta (?:property|name)="${name}" content="([^"]+)"`))?.[1] ?? "";
      const address = new URL(tag("og:image"));
      assert.strictEqual(address.pathname, `/api/pictures/share/${slug}-${locale}.jpg`);
      assert.strictEqual(tag("twitter:image"), address.href);
      assert.strictEqual(tag("twitter:card"), "summary_large_image");

      const answer = await fetch(base + address.pathname + address.search);
      assert.strictEqual(answer.headers.get("content-type"), "image/jpeg", page);
      const picture = Buffer.from(await answer.arrayBuffer());
      const { width, height } = await sharp(picture).metadata();
      assert.deepStrictEqual([width, height], [1200, 630], page);
      assert.ok(picture.length < 300 * 1024, `${page} is ${picture.length} bytes; WhatsApp skips large pictures`);
      pictures.add(picture.toString("base64"));
    }
  }
  assert.strictEqual(pictures.size, projects.length * 2, "every picture is different");
  assert.strictEqual((await fetch(`${base}/api/pictures/share/nothing-en.jpg`)).status, 404);
});
