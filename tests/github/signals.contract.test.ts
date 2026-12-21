import test from "node:test";
import assert from "node:assert";
import {
  parseGitHubRepo,
  getRepoSignals,
  getDemoSignal,
  getProjectSignals,
  type FetchLike,
} from "@/lib/github/signals";
import { formatSignalDate } from "@/lib/github/format";

const NOW = new Date("2026-12-21T10:00:00Z");

type Route = { status?: number; body?: unknown; throws?: boolean; delayMs?: number };

/** Fake fetch keyed by URL prefix; records every call. */
function fakeFetch(routes: Record<string, Route>) {
  const calls: { url: string; init?: RequestInit & { next?: unknown } }[] = [];
  const fn: FetchLike = async (input, init) => {
    const url = String(input);
    calls.push({ url, init });
    const key = Object.keys(routes)
      .filter((k) => url.startsWith(k))
      .sort((a, b) => b.length - a.length)[0];
    const route = key ? routes[key] : { status: 404, body: {} };
    if (route.delayMs) await new Promise((r) => setTimeout(r, route.delayMs));
    if (route.throws) throw new Error("network down");
    return new Response(JSON.stringify(route.body ?? {}), { status: route.status ?? 200 });
  };
  return { fn, calls };
}

const API = "https://api.github.com/repos/NabilDawud/meshwar";

const happyRoutes: Record<string, Route> = {
  [`${API}/languages`]: { body: { PHP: 6000, Blade: 2500, JavaScript: 1000, CSS: 300, Shell: 150, Dockerfile: 50 } },
  [`${API}/actions/runs`]: { body: { total_count: 12, workflow_runs: [{ conclusion: "success", html_url: "https://github.com/x" }] } },
  [API]: { body: { pushed_at: "2026-12-18T09:30:00Z", default_branch: "main", archived: false } },
};

test("parseGitHubRepo accepts public https repo URLs only", () => {
  assert.deepStrictEqual(parseGitHubRepo("https://github.com/NabilDawud/meshwar"), { owner: "NabilDawud", repo: "meshwar" });
  assert.deepStrictEqual(parseGitHubRepo("https://github.com/NabilDawud/University-Issues/"), { owner: "NabilDawud", repo: "University-Issues" });
  assert.deepStrictEqual(parseGitHubRepo("https://github.com/a/b.git"), { owner: "a", repo: "b" });
  assert.strictEqual(parseGitHubRepo("git@github.com:a/b.git"), null);
  assert.strictEqual(parseGitHubRepo("https://gitlab.com/a/b"), null);
  assert.strictEqual(parseGitHubRepo(undefined), null);
});

test("getRepoSignals reads last push, language shares and CI from the GitHub API", async () => {
  const { fn, calls } = fakeFetch(happyRoutes);
  const s = await getRepoSignals("https://github.com/NabilDawud/meshwar", { fetch: fn, now: NOW });
  assert.ok(s);
  assert.strictEqual(s.pushedAt, "2026-12-18T09:30:00Z");
  assert.strictEqual(s.ci, "passing");
  assert.strictEqual(s.checkedAt, NOW.toISOString());
  // Top 4 languages, the rest grouped; percentages of 10,000 bytes
  assert.deepStrictEqual(s.languages, [
    { name: "PHP", percent: 60 },
    { name: "Blade", percent: 25 },
    { name: "JavaScript", percent: 10 },
    { name: "CSS", percent: 3 },
    { name: "Other", percent: 2 },
  ]);
  // CI is read for the repo's default branch, completed runs only
  const runs = calls.find((c) => c.url.includes("/actions/runs"));
  assert.match(runs!.url, /branch=main/);
  assert.match(runs!.url, /status=completed/);
  // Responses are cached by Next for a day
  for (const c of calls) assert.deepStrictEqual((c.init as { next?: unknown }).next, { revalidate: 86400, tags: ["github-signals"] });
});

test("getRepoSignals sends GITHUB_TOKEN when present, never otherwise", async () => {
  const withToken = fakeFetch(happyRoutes);
  await getRepoSignals("https://github.com/NabilDawud/meshwar", { fetch: withToken.fn, now: NOW, token: "ghp_test" });
  const auth = new Headers(withToken.calls[0].init?.headers).get("authorization");
  assert.strictEqual(auth, "Bearer ghp_test");

  const without = fakeFetch(happyRoutes);
  await getRepoSignals("https://github.com/NabilDawud/meshwar", { fetch: without.fn, now: NOW, token: undefined });
  assert.strictEqual(new Headers(without.calls[0].init?.headers).get("authorization"), null);
});

test("CI is only reported when the latest completed run succeeded", async () => {
  for (const [runs, expected] of [
    [{ total_count: 1, workflow_runs: [{ conclusion: "failure" }] }, null],
    [{ total_count: 0, workflow_runs: [] }, null],
  ] as const) {
    const { fn } = fakeFetch({ ...happyRoutes, [`${API}/actions/runs`]: { body: runs } });
    const s = await getRepoSignals("https://github.com/NabilDawud/meshwar", { fetch: fn, now: NOW });
    assert.strictEqual(s?.ci, expected);
  }
  // A failing Actions endpoint drops only the CI signal
  const { fn } = fakeFetch({ ...happyRoutes, [`${API}/actions/runs`]: { status: 500 } });
  const s = await getRepoSignals("https://github.com/NabilDawud/meshwar", { fetch: fn, now: NOW });
  assert.strictEqual(s?.ci, null);
  assert.strictEqual(s?.pushedAt, "2026-12-18T09:30:00Z");
});

test("getRepoSignals returns null on 404, rate limit, network errors and timeouts", async () => {
  const url = "https://github.com/NabilDawud/meshwar";
  for (const route of [{ status: 404 }, { status: 403 }, { throws: true }] as Route[]) {
    const { fn } = fakeFetch({ ...happyRoutes, [API]: route });
    assert.strictEqual(await getRepoSignals(url, { fetch: fn, now: NOW }), null);
  }
  const slow = fakeFetch({ ...happyRoutes, [API]: { delayMs: 200, body: {} } });
  assert.strictEqual(await getRepoSignals(url, { fetch: slow.fn, now: NOW, timeoutMs: 20 }), null);
  assert.strictEqual(await getRepoSignals(undefined, { fetch: slow.fn, now: NOW }), null);
});

test("getDemoSignal reports reachable demos only, falling back from HEAD to GET", async () => {
  const ok = fakeFetch({ "https://demo.example": { status: 200 } });
  assert.deepStrictEqual(await getDemoSignal("https://demo.example", { fetch: ok.fn, now: NOW }), {
    checkedAt: NOW.toISOString(),
  });
  assert.strictEqual(ok.calls[0].init?.method, "HEAD");
  // `cache: "no-store"` would turn every page with a demo into a dynamic route
  // (found in the build output); the check must use the daily data cache instead.
  assert.notStrictEqual(ok.calls[0].init?.cache, "no-store");
  assert.deepStrictEqual(ok.calls[0].init?.next, { revalidate: 86400, tags: ["github-signals"] });

  // Some hosts reject HEAD; a GET that succeeds still counts
  let n = 0;
  const headRejected: FetchLike = async (_u, init) =>
    new Response(null, { status: init?.method === "HEAD" ? 405 : (n++, 200) });
  assert.ok(await getDemoSignal("https://demo.example", { fetch: headRejected, now: NOW }));
  assert.strictEqual(n, 1);

  for (const route of [{ status: 503 }, { throws: true }] as Route[]) {
    const { fn } = fakeFetch({ "https://demo.example": route });
    assert.strictEqual(await getDemoSignal("https://demo.example", { fetch: fn, now: NOW }), null);
  }
  assert.strictEqual(await getDemoSignal(undefined, { fetch: ok.fn, now: NOW }), null);
});

test("getProjectSignals combines repo and demo signals and skips what a project lacks", async () => {
  const { fn, calls } = fakeFetch({ ...happyRoutes, "https://demo.example": { status: 200 } });
  const both = await getProjectSignals(
    { links: { github: "https://github.com/NabilDawud/meshwar", liveDemo: "https://demo.example" } },
    { fetch: fn, now: NOW }
  );
  assert.ok(both.repo && both.demo);

  const before = calls.length;
  const none = await getProjectSignals({ links: {} }, { fetch: fn, now: NOW });
  assert.deepStrictEqual(none, { repo: null, demo: null });
  assert.strictEqual(calls.length, before, "no requests for a project without links");
});

test("formatSignalDate is deterministic in both languages (UTC, Latin digits)", () => {
  assert.strictEqual(formatSignalDate("2026-12-18T23:30:00Z", "en"), "18 Dec 2026");
  assert.strictEqual(formatSignalDate("2026-12-18T23:30:00Z", "ar"), "18 ديسمبر 2026");
  assert.strictEqual(formatSignalDate("2026-01-01T00:00:00Z", "en"), "1 Jan 2026");
  assert.strictEqual(formatSignalDate("not a date", "en"), null);
});
