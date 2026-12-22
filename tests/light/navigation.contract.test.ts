import test from "node:test";
import assert from "node:assert";
import fs from "node:fs";
import path from "node:path";
import { isCurrentPath, isKnownPath } from "@/lib/navigation";

test("The menu marks the current page, also in the HTML built under /en", () => {
  assert.ok(isCurrentPath("/about", "/about", "en"));
  assert.ok(isCurrentPath("/en/about", "/about", "en"));
  assert.ok(isCurrentPath("/ar/about", "/about", "ar"));
  assert.ok(isCurrentPath("/en/projects/orbit", "/projects", "en"));
});

test("The menu does not mark other pages or sections of the home page", () => {
  assert.ok(!isCurrentPath("/about", "/contact", "en"));
  assert.ok(!isCurrentPath("/", "/#focus", "en"));
  assert.ok(!isCurrentPath("/projects-archive", "/projects", "en"));
  assert.ok(!isCurrentPath("/about", "/", "en"));
});

test("Every page of the site is a known address, so none of them answers 404", () => {
  const root = "src/app/[locale]";
  const pages = fs
    .readdirSync(root, { recursive: true, encoding: "utf8" })
    .filter((file) => path.basename(file) === "page.tsx" && !file.includes("[..."))
    .map((file) => `/${path.dirname(file).replace(/^\.$/, "").replaceAll(path.sep, "/").replace(/\[\w+\]/g, "example")}`);

  assert.ok(pages.includes("/projects/example"));
  for (const page of pages) assert.ok(isKnownPath(page), `add ${page} to isKnownPath in src/lib/navigation.ts`);
  for (const wrong of ["/nothing", "/about/more", "/projects/a/b"]) assert.ok(!isKnownPath(wrong));
});
