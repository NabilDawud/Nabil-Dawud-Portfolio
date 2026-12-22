import test from "node:test";
import assert from "node:assert";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createReader } from "@keystatic/core/reader";
import keystaticConfig from "../../keystatic.config";
import { createProjectDraft, type CreateDraftOptions } from "../../scripts/lib/project-draft";
import { normalizeProject } from "@/lib/content/normalize";
import { validateProject } from "@/lib/content/validate";
import { getAllProjects, loadProjects } from "@/lib/content/projects";

const NOW = new Date("2026-12-22T10:00:00Z");
const REPO_URL = "https://github.com/NabilDawud/Clinic-Booking";
const API = "https://api.github.com/repos/NabilDawud/Clinic-Booking";

const metadata = {
  name: "Clinic-Booking",
  html_url: REPO_URL,
  description: "Appointment booking for clinics",
  homepage: "https://clinic.example.com",
  topics: ["laravel", "tailwind-css", "gaza"],
  private: false,
};

type Reply = { status?: number; json?: unknown; text?: string };

function github(overrides: { repo?: Reply; languages?: Reply; readme?: Reply } = {}) {
  const calls: { url: string; headers: Record<string, string> }[] = [];
  const replies: Record<string, Reply> = {
    [API]: overrides.repo ?? { json: metadata },
    [`${API}/languages`]: overrides.languages ?? { json: { PHP: 7000, JavaScript: 2900, Shell: 100 } },
    [`${API}/readme`]: overrides.readme ?? { text: "# Clinic Booking System\n\nBook a visit." },
  };
  const fetch: CreateDraftOptions["fetch"] = async (url, init) => {
    calls.push({ url, headers: (init?.headers ?? {}) as Record<string, string> });
    const r = replies[url] ?? { status: 404 };
    return new Response(r.text ?? JSON.stringify(r.json ?? {}), { status: r.status ?? 200 });
  };
  return { fetch, calls };
}

/** A throwaway site root with one existing published project in it. */
function siteRoot(t: { after: (fn: () => void) => void }) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "project-new-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const dir = path.join(root, "content", "projects");
  fs.mkdirSync(dir, { recursive: true });
  fs.copyFileSync(
    path.join("content", "projects", "apartment-marketplace.json"),
    path.join(dir, "apartment-marketplace.json")
  );
  return { root, dir };
}

const files = (dir: string) => fs.readdirSync(dir).sort();

test("A repo becomes a hidden draft filled only with facts GitHub reports", async (t) => {
  const { dir } = siteRoot(t);
  const { fetch, calls } = github();
  const result = await createProjectDraft(REPO_URL, { dir, fetch, now: NOW, token: undefined });

  assert.strictEqual(result.slug, "clinic-booking");
  const raw = JSON.parse(fs.readFileSync(result.file, "utf8"));
  assert.strictEqual(raw.published, false);
  assert.strictEqual(raw.status, "pending-verification");
  assert.strictEqual(raw.featured, false);
  assert.strictEqual(raw.updatedAt, "2026-12-22");
  const existing = JSON.parse(fs.readFileSync(path.join(dir, "apartment-marketplace.json"), "utf8"));
  assert.strictEqual(raw.order, existing.order + 1, "goes after the last existing project");
  assert.ok(!("homeOrder" in raw), "never placed on the home page by itself");
  assert.strictEqual(raw.title.en, "Clinic Booking System", "README heading");
  assert.strictEqual(raw.tagline.en, "Appointment booking for clinics");
  assert.deepStrictEqual(raw.links, { liveDemo: "https://clinic.example.com", github: REPO_URL });
  // Languages under 5% and topics that aren't technologies are left out
  assert.deepStrictEqual(raw.techStack, ["PHP", "JavaScript", "Laravel", "Tailwind CSS"]);
  assert.deepStrictEqual(result.skippedTopics, ["gaza"]);
  // Everything GitHub can't tell us is an explicit TODO, with Arabic left empty
  assert.match(raw.problem.en, /^TODO/);
  assert.match(raw.ownership.en, /^TODO/);
  assert.match(raw.keyFeatures.en[0], /^TODO/);
  assert.deepStrictEqual(raw.keyFeatures.ar, []);
  assert.ok(!("ar" in raw.problem));

  for (const c of calls) assert.ok(!("authorization" in c.headers));
});

test("The draft loads, stays off the site, and opens in the dashboard", async (t) => {
  const { root, dir } = siteRoot(t);
  await createProjectDraft(REPO_URL, { dir, fetch: github().fetch, now: NOW });

  assert.deepStrictEqual(getAllProjects({ dir }).map((p) => p.slug), ["apartment-marketplace"]);
  const draft = loadProjects({ dir, includeDrafts: true }).find((p) => p.slug === "clinic-booking");
  assert.ok(draft);

  const entry = await createReader(root, keystaticConfig).collections.projects.readOrThrow("clinic-booking");
  const plain = (v: unknown) => JSON.parse(JSON.stringify(v));
  assert.deepStrictEqual(plain(normalizeProject(entry)), plain(draft));
});

test("Existing projects are never overwritten or duplicated", async (t) => {
  const { dir } = siteRoot(t);
  const opts = { dir, fetch: github().fetch, now: NOW };
  const { file } = await createProjectDraft(REPO_URL, opts);
  const before = fs.readFileSync(file, "utf8");

  await assert.rejects(createProjectDraft(REPO_URL, opts), /already/);
  // Same repo under another slug (real case: apartment-maintenance-marketplace)
  await assert.rejects(
    createProjectDraft("https://github.com/nabildawud/clinic-booking/", {
      ...opts,
      slug: "other",
      fetch: async (url) => github().fetch!(url.replace("nabildawud/clinic-booking", "NabilDawud/Clinic-Booking")),
    }),
    /already.*clinic-booking/
  );
  // Same slug, different repo
  await assert.rejects(
    createProjectDraft(REPO_URL, { ...opts, slug: "apartment-marketplace" }),
    /already/
  );
  assert.strictEqual(fs.readFileSync(file, "utf8"), before);
  assert.deepStrictEqual(files(dir), ["apartment-marketplace.json", "clinic-booking.json"]);
});

test("Bad input, private repos and GitHub failures stop with a clear message and write nothing", async (t) => {
  const { dir } = siteRoot(t);
  const run = (url: string, gh = github(), slug?: string) =>
    createProjectDraft(url, { dir, fetch: gh.fetch, now: NOW, slug });

  await assert.rejects(run("git@github.com:a/b.git"), /https:\/\/github\.com/);
  await assert.rejects(run(REPO_URL, github(), "../escape"), /slug/);
  await assert.rejects(run(REPO_URL, github({ repo: { status: 404 } })), /not found or private/);
  await assert.rejects(run(REPO_URL, github({ repo: { status: 403 } })), /rate limit/);
  // A token can read private repos, but drafts are committed to a public one
  await assert.rejects(run(REPO_URL, github({ repo: { json: { ...metadata, private: true } } })), /private/);
  assert.deepStrictEqual(files(dir), ["apartment-marketplace.json"]);
});

test("Sparse or unusable repo data falls back to TODOs instead of guesses", async (t) => {
  const { dir } = siteRoot(t);
  const { fetch } = github({
    repo: { json: { ...metadata, description: null, homepage: "http://insecure.example.com", topics: [] } },
    languages: { status: 500 },
    readme: { text: "<h1>About Laravel</h1>" },
  });
  const { file } = await createProjectDraft(REPO_URL, { dir, fetch, now: NOW });
  const raw = JSON.parse(fs.readFileSync(file, "utf8"));
  assert.strictEqual(raw.title.en, "Clinic Booking", "boilerplate README heading ignored");
  assert.match(raw.tagline.en, /^TODO/);
  assert.deepStrictEqual(raw.techStack, []);
  assert.deepStrictEqual(raw.links, { github: REPO_URL });
});

test("Arabic in a description goes to the Arabic field; emails are never copied", async (t) => {
  const { dir } = siteRoot(t);
  const tagline = async (slug: string, description: string) => {
    const gh = github({ repo: { json: { ...metadata, html_url: `https://github.com/NabilDawud/${slug}`, description } } });
    const { file } = await createProjectDraft(REPO_URL, { dir, fetch: gh.fetch, now: NOW, slug });
    return JSON.parse(fs.readFileSync(file, "utf8")).tagline;
  };
  assert.deepStrictEqual(await tagline("both", "حجز المواعيد | Appointment booking"), {
    en: "Appointment booking",
    ar: "حجز المواعيد",
  });
  const arabicOnly = await tagline("arabic", "حجز المواعيد");
  assert.match(arabicOnly.en, /^TODO/);
  assert.strictEqual(arabicOnly.ar, "حجز المواعيد");
  assert.match((await tagline("mail", "Contact me@example.com")).en, /^TODO/);
});

test("A project can't be published while TODO text is left in it", () => {
  const base = JSON.parse(fs.readFileSync("content/projects/apartment-marketplace.json", "utf8"));
  const withTodo = { ...base, keyFeatures: { ...base.keyFeatures, en: ["TODO: list the features"] } };
  assert.throws(() => validateProject(normalizeProject(withTodo), "x.json"), /TODO/);
  assert.doesNotThrow(() => validateProject(normalizeProject({ ...withTodo, published: false }), "x.json"));
  // The word inside normal copy is fine (a "TODO app" is a legitimate project)
  const prose = { ...base, tagline: { ...base.tagline, en: "A TODO app for teams" } };
  assert.doesNotThrow(() => validateProject(normalizeProject(prose), "x.json"));
});
