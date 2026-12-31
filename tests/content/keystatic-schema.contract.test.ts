import test from "node:test";
import assert from "node:assert";
import fs from "node:fs";
import path from "node:path";
import { createReader } from "@keystatic/core/reader";
import keystaticConfig from "../../keystatic.config";
import {
  normalizeProject,
  normalizeSkills,
  normalizeJourney,
  normalizeCertifications,
  normalizeProfile,
} from "@/lib/content/normalize";
import { getAllProjects, loadProjects } from "@/lib/content/projects";
import { skillGroups, aiWorkflowTools } from "@/data/skills";
import { journeyEntries } from "@/data/journey";
import { certifications } from "@/data/certifications";
import { profile } from "@/data/profile";

const reader = createReader(process.cwd(), keystaticConfig);
const plain = <T>(v: T): T => JSON.parse(JSON.stringify(v));

test("Dashboard schema covers every project field", () => {
  const schemaKeys = Object.keys(keystaticConfig.collections!.projects.schema).sort();
  const loaded = getAllProjects();
  const projectKeys = new Set<string>();
  for (const p of loaded) Object.keys(p).forEach((k) => projectKeys.add(k));
  projectKeys.delete("id"); // derived from slug
  // Optional keys some projects omit (disclaimers) still need a schema field
  for (const key of ["disclaimers", "cover", "phone", "film"]) projectKeys.add(key);
  assert.deepStrictEqual(schemaKeys, [...projectKeys].sort());
});

test("Keystatic opens every project file, and it loads the same as on the site", async () => {
  const entries = await reader.collections.projects.all();
  const files = fs.readdirSync(path.join("content", "projects")).filter((f) => f.endsWith(".json"));
  assert.strictEqual(entries.length, files.length);

  const site = loadProjects({ includeDrafts: true });
  for (const { slug, entry } of entries) {
    const fromDashboard = plain(normalizeProject(entry));
    const onSite = plain(site.find((p) => p.slug === slug));
    assert.deepStrictEqual(fromDashboard, onSite, `project "${slug}" differs between dashboard and site`);
  }
});

test("Keystatic opens the skills, journey and certifications singletons unchanged", async () => {
  const skills = await reader.singletons.skills.readOrThrow();
  assert.deepStrictEqual(plain(normalizeSkills(skills)), plain({ groups: skillGroups, aiWorkflowTools }));

  const journey = await reader.singletons.journey.readOrThrow();
  assert.deepStrictEqual(plain(normalizeJourney(journey)), plain({ entries: journeyEntries }));

  const certs = await reader.singletons.certifications.readOrThrow();
  assert.deepStrictEqual(plain(normalizeCertifications(certs)), plain({ items: certifications }));

  const portrait = await reader.singletons.profile.readOrThrow();
  assert.deepStrictEqual(plain(normalizeProfile(portrait)), plain(profile));
});

test("Without the GitHub App configured, the dashboard uses local storage", () => {
  if (process.env.NEXT_PUBLIC_KEYSTATIC_GITHUB_APP_SLUG || process.env.NEXT_PUBLIC_KEYSTATIC_STORAGE) return;
  assert.strictEqual(keystaticConfig.storage.kind, "local");
});
