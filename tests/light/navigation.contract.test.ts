import test from "node:test";
import assert from "node:assert";
import { isCurrentPath } from "@/lib/navigation";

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
