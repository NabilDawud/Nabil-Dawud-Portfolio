import test from "node:test";
import assert from "node:assert";
import fs from "node:fs";
import { isDashboardEnabled } from "@/lib/content/dashboard";
import { config as proxyConfig } from "@/proxy";
import robots from "@/app/robots";

test("Dashboard is on in development and off in production without the GitHub App", () => {
  assert.strictEqual(isDashboardEnabled({ NODE_ENV: "development" }), true);
  if (!process.env.NEXT_PUBLIC_KEYSTATIC_GITHUB_APP_SLUG && !process.env.NEXT_PUBLIC_KEYSTATIC_STORAGE) {
    assert.strictEqual(isDashboardEnabled({ NODE_ENV: "production" }), false);
  }
});

test("Dashboard routes bypass locale routing and are hidden from search engines", () => {
  const matcher = new RegExp(`^${proxyConfig.matcher[0]}$`);
  assert.strictEqual(matcher.test("/keystatic"), false, "/keystatic must not be rewritten to /en");
  assert.strictEqual(matcher.test("/keystatic/collection/projects"), false);
  assert.strictEqual(matcher.test("/projects"), true, "site pages still go through the proxy");

  const rules = robots().rules;
  const disallow = (Array.isArray(rules) ? rules : [rules]).flatMap((r) => r.disallow ?? []);
  assert.ok(disallow.includes("/keystatic"));

  const layout = fs.readFileSync("src/app/keystatic/layout.tsx", "utf8");
  assert.match(layout, /index:\s*false/);
});
