import test from "node:test";
import assert from "node:assert";
import { arDictionary, enDictionary } from "@/i18n";

// Needs a running site: TEST_BASE_URL=http://localhost:3000
const base = process.env.TEST_BASE_URL ?? "http://localhost:3000";

const missing = [
  { path: "/no-such-page", lang: "en", t: enDictionary, home: "/", projects: "/projects" },
  { path: "/about/no-such-page", lang: "en", t: enDictionary, home: "/", projects: "/projects" },
  { path: "/ar/no-such-page", lang: "ar", t: arDictionary, home: "/ar", projects: "/ar/projects" },
  { path: "/ar/projects/a/b", lang: "ar", t: arDictionary, home: "/ar", projects: "/ar/projects" },
] as const;

for (const { path, lang, t, home, projects } of missing) {
  test(`${path} answers 404 with a complete page in the visitor's language`, async () => {
    const response = await fetch(base + path);
    assert.strictEqual(response.status, 404);

    const html = await response.text();
    assert.match(html, new RegExp(`<html[^>]*lang="${lang}"`));
    assert.match(html, /<meta name="robots" content="noindex/);
    assert.ok(html.includes(`<title>${t.missing.tabTitle} | `), "the tab says what happened");

    const main = html.match(/<main[\s\S]*?<\/main>/)?.[0] ?? "";
    assert.ok(main.includes(t.missing.title), "the message is in the HTML, before any script runs");
    assert.ok(main.includes(`href="${home}"`));
    assert.ok(main.includes(`href="${projects}"`));
  });
}

for (const path of ["/projects/no-such-project", "/ar/projects/no-such-project", "/api/nothing", "/assets/nothing.png"]) {
  test(`${path} answers 404`, async () => {
    assert.strictEqual((await fetch(base + path)).status, 404);
  });
}
