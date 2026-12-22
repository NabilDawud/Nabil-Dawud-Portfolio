import test from "node:test";
import assert from "node:assert";
import fs from "node:fs";
import path from "node:path";
import * as HomeComponents from "@/components/home";

test("The home page shows the hero, then the projects, then everything else", () => {
  const order = ["HeroSection", "SelectedWorkSection", "TechnicalFocusSection", "JourneyPreviewSection", "ContactCtaSection"];
  const source = fs.readFileSync(path.resolve(process.cwd(), "src/app/[locale]/page.tsx"), "utf-8");

  const positions = order.map((name) => {
    assert.strictEqual(typeof HomeComponents[name as keyof typeof HomeComponents], "function", `${name} is exported`);
    return source.indexOf(`<${name}`);
  });
  assert.ok(positions.every((p) => p > 0), "every section is on the page");
  assert.deepStrictEqual(positions, [...positions].sort((a, b) => a - b));
  assert.match(source, /<SelectedWorkSection\s+projects=\{getHomeProjects\(\)\}\s*\/>/);
});

test("The header links reach the sections of the home page", () => {
  const read = (name: string) => fs.readFileSync(path.resolve(process.cwd(), `src/components/home/${name}.tsx`), "utf-8");
  assert.match(read("SelectedWorkSection"), /id="selected-work"/);
  assert.match(read("TechnicalFocusSection"), /id="focus"/);
  assert.match(read("JourneyPreviewSection"), /id="journey"/);
});
