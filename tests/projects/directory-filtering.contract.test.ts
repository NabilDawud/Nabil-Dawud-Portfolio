import test from "node:test";
import assert from "node:assert";
import { ProjectTile, ProjectsDirectoryContent } from "@/components/projects";
import { localizePath } from "@/lib/navigation";
import {
  ALLOWED_CATEGORIES,
  filterProjectsByCategory,
  getCategoryCount,
  getSafeBackUrl,
  isValidCategory,
} from "@/data/projects-helpers";
import { getAllProjects, getProjectBySlug } from "@/lib/content/projects";

const AUDITED_SLUGS = ["meshwar", "masar", "apartment-marketplace", "orbit", "university-issues"];


test("Task 2 (Step 2): Projects Directory contract and component exports", () => {
  // 1. Component exports exist
  assert.strictEqual(typeof ProjectsDirectoryContent, "function");
  assert.strictEqual(typeof ProjectTile, "function");

  const all = getAllProjects();
  const audited = all.filter((p) => AUDITED_SLUGS.includes(p.slug));
  assert.strictEqual(audited.length, AUDITED_SLUGS.length);

  // 2. Canonical categories mapping
  assert.strictEqual(ALLOWED_CATEGORIES.length, 4);
  const categories = ["all", ...ALLOWED_CATEGORIES];

  categories.forEach((cat) => {
    assert.strictEqual(isValidCategory(cat), true);
    const filtered = filterProjectsByCategory(all, cat);
    assert.ok(filtered.length > 0, `Category ${cat} must return at least 1 project`);
  });

  // 3. Fallback on invalid category
  const fallback = filterProjectsByCategory(all, "invalid-category-xyz");
  assert.strictEqual(fallback.length, all.length);

  // 4. Exact project counts per category
  assert.strictEqual(getCategoryCount(all, "all"), all.length);
  assert.strictEqual(getCategoryCount(audited, "flagship"), 2);
  assert.strictEqual(getCategoryCount(audited, "backend-api"), 1);
  assert.strictEqual(getCategoryCount(audited, "fullstack"), 1);
  assert.strictEqual(getCategoryCount(audited, "academic"), 1);

  // 5. Mishwar flagship prominence
  const mishwar = getProjectBySlug("meshwar");
  assert.ok(mishwar, "Mishwar must exist");
  assert.strictEqual(mishwar.featured, true, "Mishwar must be flagged as featured/flagship");
  assert.strictEqual(mishwar.category, "flagship");

  // 6. Return context security
  assert.strictEqual(getSafeBackUrl("flagship"), "/projects?category=flagship");
  assert.strictEqual(getSafeBackUrl("backend-api"), "/projects?category=backend-api");
  assert.strictEqual(getSafeBackUrl("fullstack"), "/projects?category=fullstack");
  assert.strictEqual(getSafeBackUrl("academic"), "/projects?category=academic");
  assert.strictEqual(getSafeBackUrl("all"), "/projects");
  assert.strictEqual(getSafeBackUrl("malicious-value"), "/projects");
  assert.strictEqual(getSafeBackUrl(null), "/projects");

  // 7. The filter keeps the language (it used to drop Arabic visitors on the English page)
  assert.strictEqual(localizePath(getSafeBackUrl("flagship"), "ar"), "/ar/projects?category=flagship");
  assert.strictEqual(localizePath(getSafeBackUrl("all"), "ar"), "/ar/projects");
});
