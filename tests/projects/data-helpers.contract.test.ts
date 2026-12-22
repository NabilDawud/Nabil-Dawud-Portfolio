import test from "node:test";
import assert from "node:assert";
import {
  getAllProjects,
  getProjectBySlug,
  getAdjacentProjects,
} from "@/lib/content/projects";
import {
  filterProjectsByCategory,
  isValidCategory,
  getCategoryCount,
  getSafeBackUrl,
  ALLOWED_CATEGORIES,
  isTeamProject,
} from "@/data/projects-helpers";

const AUDITED_SLUGS = ["meshwar", "masar", "apartment-marketplace", "orbit", "university-issues"];

test("Task 2 (Step 1): Data helpers and canonical category contracts", () => {
  // 1. getAllProjects
  const all = getAllProjects();
  // Content can grow; the 5 audited projects must always be present.
  for (const slug of AUDITED_SLUGS) {
    assert.ok(all.some((p) => p.slug === slug), `${slug} must be published`);
  }

  // 2. getProjectBySlug
  const meshwar = getProjectBySlug("meshwar");
  assert.ok(meshwar);
  assert.strictEqual(meshwar.slug, "meshwar");

  const nonExistent = getProjectBySlug("non-existent");
  assert.strictEqual(nonExistent, undefined);

  // 3. getAdjacentProjects (circular adjacent navigation)
  const adjacentMeshwar = getAdjacentProjects("meshwar");
  assert.ok(adjacentMeshwar);
  const at = all.findIndex((p) => p.slug === "meshwar");
  assert.strictEqual(adjacentMeshwar.prev.slug, all[(at - 1 + all.length) % all.length].slug);
  assert.strictEqual(adjacentMeshwar.next.slug, all[(at + 1) % all.length].slug);

  const last = all[all.length - 1];
  const adjacentLast = getAdjacentProjects(last.slug);
  assert.ok(adjacentLast);
  assert.strictEqual(adjacentLast.prev.slug, all[all.length - 2].slug);
  assert.strictEqual(adjacentLast.next.slug, all[0].slug);

  // Unknown slug adjacent returns undefined
  assert.strictEqual(getAdjacentProjects("unknown-slug"), undefined);

  // 4. Canonical categories & isValidCategory
  assert.deepStrictEqual(ALLOWED_CATEGORIES, [
    "flagship",
    "backend-api",
    "fullstack",
    "academic",
  ]);

  assert.strictEqual(isValidCategory("all"), true);
  assert.strictEqual(isValidCategory("flagship"), true);
  assert.strictEqual(isValidCategory("backend-api"), true);
  assert.strictEqual(isValidCategory("fullstack"), true);
  assert.strictEqual(isValidCategory("academic"), true);
  assert.strictEqual(isValidCategory("invalid-cat"), false);
  assert.strictEqual(isValidCategory(null), false);
  assert.strictEqual(isValidCategory(undefined), false);

  // 5. filterProjectsByCategory (exact counts are pinned to the audited set)
  const audited = all.filter((p) => AUDITED_SLUGS.includes(p.slug));
  assert.strictEqual(filterProjectsByCategory(all, "all").length, all.length);
  assert.strictEqual(filterProjectsByCategory(audited, "flagship").length, 2);
  assert.strictEqual(filterProjectsByCategory(audited, "backend-api").length, 1);
  assert.strictEqual(filterProjectsByCategory(audited, "fullstack").length, 1);
  assert.strictEqual(filterProjectsByCategory(audited, "academic").length, 1);
  assert.strictEqual(filterProjectsByCategory(all, "invalid-cat").length, all.length); // fallback to all

  // 6. getCategoryCount
  assert.strictEqual(getCategoryCount(all, "all"), all.length);
  assert.strictEqual(getCategoryCount(audited, "flagship"), 2);
  assert.strictEqual(getCategoryCount(audited, "backend-api"), 1);
  assert.strictEqual(getCategoryCount(audited, "fullstack"), 1);
  assert.strictEqual(getCategoryCount(audited, "academic"), 1);

  // 7. getSafeBackUrl allowlisting security
  assert.strictEqual(getSafeBackUrl("flagship"), "/projects?category=flagship");
  assert.strictEqual(getSafeBackUrl("backend-api"), "/projects?category=backend-api");
  assert.strictEqual(getSafeBackUrl("fullstack"), "/projects?category=fullstack");
  assert.strictEqual(getSafeBackUrl("academic"), "/projects?category=academic");
  assert.strictEqual(getSafeBackUrl("all"), "/projects");
  assert.strictEqual(getSafeBackUrl(null), "/projects");
  assert.strictEqual(getSafeBackUrl(""), "/projects");
  assert.strictEqual(getSafeBackUrl("https://evil.com"), "/projects");
  assert.strictEqual(getSafeBackUrl("/etc/passwd"), "/projects");

  // 8. isTeamProject ownership helper
  assert.strictEqual(isTeamProject(meshwar!), false);
  const masar = getProjectBySlug("masar");
  assert.strictEqual(isTeamProject(masar!), true);
  const orbit = getProjectBySlug("orbit");
  assert.strictEqual(isTeamProject(orbit!), true);
});
