import test from "node:test";
import assert from "node:assert";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import legacy from "../fixtures/legacy-content.json";
import {
  loadProjects,
  getAllProjects,
  getProjectBySlug,
  getAdjacentProjects,
  getHomeProjects,
} from "@/lib/content/projects";
import { ContentValidationError } from "@/lib/content/validate";

function makeProject(slug: string, extra: Record<string, unknown>) {
  return {
    ...JSON.parse(JSON.stringify(legacy.projects[0])),
    id: slug,
    slug,
    published: true,
    team: false,
    updatedAt: "2026-12-01",
    diagram: null,
    ...extra,
  };
}

function makeDir(projects: Record<string, unknown>[]): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "content-projects-"));
  for (const p of projects) {
    fs.writeFileSync(path.join(dir, `${p.slug}.json`), JSON.stringify(p, null, 2));
  }
  return dir;
}

const dir = makeDir([
  makeProject("charlie", { order: 3, homeOrder: null }),
  makeProject("alpha", { order: 1, homeOrder: 2 }),
  makeProject("bravo", { order: 2, homeOrder: 1, team: true }),
  makeProject("draft", {
    order: 0,
    homeOrder: 3,
    published: false,
    title: { en: "WIP", ar: "" },
  }),
]);

test("getAllProjects returns published projects only, sorted by order", () => {
  assert.deepStrictEqual(
    getAllProjects({ dir }).map((p) => p.slug),
    ["alpha", "bravo", "charlie"]
  );
  assert.deepStrictEqual(
    loadProjects({ dir, includeDrafts: true }).map((p) => p.slug),
    ["draft", "alpha", "bravo", "charlie"]
  );
});

test("getProjectBySlug hides drafts", () => {
  assert.strictEqual(getProjectBySlug("bravo", { dir })?.team, true);
  assert.strictEqual(getProjectBySlug("draft", { dir }), undefined);
  assert.strictEqual(getProjectBySlug("missing", { dir }), undefined);
});

test("getHomeProjects returns published projects with a homeOrder, sorted by it", () => {
  assert.deepStrictEqual(
    getHomeProjects({ dir }).map((p) => p.slug),
    ["bravo", "alpha"]
  );
});

test("getAdjacentProjects wraps around and skips drafts", () => {
  const first = getAdjacentProjects("alpha", { dir });
  assert.strictEqual(first?.prev.slug, "charlie");
  assert.strictEqual(first?.next.slug, "bravo");
  assert.strictEqual(getAdjacentProjects("draft", { dir }), undefined);
});

test("a file whose slug does not match its filename is rejected", () => {
  const bad = makeDir([makeProject("real-slug", { order: 1, homeOrder: null })]);
  fs.renameSync(path.join(bad, "real-slug.json"), path.join(bad, "other-name.json"));
  assert.throws(
    () => loadProjects({ dir: bad }),
    (err: unknown) =>
      err instanceof ContentValidationError && /other-name\.json/.test(err.message) && /filename/.test(err.message)
  );
});

test("an invalid published project fails with its filename", () => {
  const bad = makeDir([
    makeProject("broken", { order: 1, homeOrder: null, status: "awesome" }),
  ]);
  assert.throws(() => loadProjects({ dir: bad }), /broken\.json.*status/);
});

test("the real content directory loads, with all 5 audited projects published", () => {
  // Later projects, reordering and home placement are the owner's to change.
  const slugs = getAllProjects().map((p) => p.slug);
  for (const slug of ["meshwar", "masar", "apartment-marketplace", "orbit", "university-issues"]) {
    assert.ok(slugs.includes(slug), `${slug} must be published`);
  }
});
