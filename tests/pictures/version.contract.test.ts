import test from "node:test";
import assert from "node:assert";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { picturesVersion } from "@/lib/pictures/version";

// Needs a running site: TEST_BASE_URL=http://localhost:3000
const base = process.env.TEST_BASE_URL ?? "http://localhost:3000";

test("The version changes when a picture is replaced, added or renamed, and only then", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "pictures-"));
  const file = (name: string) => path.join(root, "assets", name);
  const version = () => picturesVersion(["assets"], root);
  try {
    fs.mkdirSync(file("one"), { recursive: true });
    fs.writeFileSync(file("one/image.webp"), "first");
    const before = version();
    assert.match(before, /^[0-9a-f]{8}$/);
    assert.strictEqual(version(), before);

    fs.writeFileSync(file("one/image.webp"), "second");
    const replaced = version();
    assert.notStrictEqual(replaced, before);

    fs.writeFileSync(file("two.webp"), "new");
    const added = version();
    assert.notStrictEqual(added, replaced);

    fs.renameSync(file("two.webp"), file("three.webp"));
    assert.notStrictEqual(version(), added);

    fs.rmSync(file("three.webp"));
    fs.writeFileSync(file("one/image.webp"), "first");
    assert.strictEqual(version(), before);
  } finally {
    fs.rmSync(root, { recursive: true });
  }
});

test("Only the Picture component uses next/image, so no picture misses its version", () => {
  const files = fs.readdirSync("src", { recursive: true, encoding: "utf8" }).filter((name) => /\.tsx?$/.test(name));
  const users = files.filter((name) => fs.readFileSync(path.join("src", name), "utf8").includes('from "next/image"'));
  assert.deepStrictEqual(users, [path.join("components", "ui", "Picture.tsx")]);
});

test("Pages ask for the current version of every picture, and no other version is served", async () => {
  const wanted = `v=${picturesVersion()}`;
  for (const page of ["/", "/ar/about", "/projects/dukkanak"]) {
    const html = (await (await fetch(base + page)).text()).replaceAll("&amp;", "&");
    const pictures = [...new Set(html.match(/\/_next\/image\?url=[^"\s]+/g))];
    assert.ok(pictures.length > 0, page);
    for (const picture of pictures) {
      const source = new URL(picture, base).searchParams.get("url") ?? "";
      assert.ok(source.endsWith(`?${wanted}`), `${page}: ${source}`);
    }
    const first = await fetch(base + pictures[0]);
    assert.strictEqual(first.status, 200, pictures[0]);
    assert.match(first.headers.get("content-type") ?? "", /^image\//);
    for (const wrong of [pictures[0].replace(encodeURIComponent(`?${wanted}`), ""), pictures[0].replace(wanted.slice(2), "00000000")]) {
      assert.strictEqual((await fetch(base + wrong)).status, 400, wrong);
    }
  }
});
