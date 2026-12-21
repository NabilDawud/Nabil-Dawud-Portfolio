import test from "node:test";
import assert from "node:assert";
import legacy from "../fixtures/legacy-content.json";
import { getAllProjects } from "@/lib/content/projects";
import { validateSkills } from "@/lib/content/validate";
import { skillGroups, aiWorkflowTools } from "@/data/skills";
import { journeyEntries } from "@/data/journey";
import { certifications } from "@/data/certifications";
import skillsRaw from "../../content/skills.json";
import { normalizeSkills } from "@/lib/content/normalize";

const NEW_PROJECT_FIELDS = ["published", "order", "homeOrder", "team", "updatedAt", "diagram"];

const plain = <T>(v: T): T => JSON.parse(JSON.stringify(v));

test("Migration: every legacy project is unchanged apart from the new fields", () => {
  const loaded = getAllProjects();
  assert.strictEqual(loaded.length, legacy.projects.length);

  legacy.projects.forEach((before, i) => {
    const after = plain(loaded[i]) as unknown as Record<string, unknown>;
    for (const field of NEW_PROJECT_FIELDS) delete after[field];
    assert.deepStrictEqual(after, before, `project "${before.slug}" changed during migration`);
  });
});

test("Migration: legacy order is kept and the hard-coded IDs map onto the new fields", () => {
  const loaded = getAllProjects();
  assert.deepStrictEqual(
    loaded.map((p) => p.slug),
    legacy.projects.map((p) => p.slug)
  );
  const bySlug = Object.fromEntries(loaded.map((p) => [p.slug, p]));
  assert.deepStrictEqual(
    loaded.filter((p) => p.team).map((p) => p.slug),
    ["masar", "orbit"]
  );
  assert.strictEqual(bySlug.meshwar.diagram, "mishwar");
  assert.strictEqual(bySlug["university-issues"].updatedAt, "2026-07-01");
});

test("Migration: skills, journey and certifications are unchanged", () => {
  assert.deepStrictEqual(plain(skillGroups), legacy.skillGroups);
  assert.deepStrictEqual(plain(aiWorkflowTools), legacy.aiWorkflowTools);
  assert.deepStrictEqual(plain(journeyEntries), legacy.journeyEntries);
  assert.deepStrictEqual(plain(certifications), legacy.certifications);
});

test("Skills reference only projects that exist", () => {
  const ids = getAllProjects().map((p) => p.id);
  assert.doesNotThrow(() => validateSkills(normalizeSkills(skillsRaw), ids, "content/skills.json"));
});
