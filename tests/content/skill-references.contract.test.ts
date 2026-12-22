import test from "node:test";
import assert from "node:assert";
import { getAllProjects } from "@/lib/content/projects";
import { validateSkills } from "@/lib/content/validate";
import { normalizeSkills } from "@/lib/content/normalize";
import skillsRaw from "../../content/skills.json";

test("Skills reference only published projects", () => {
  const ids = getAllProjects().map((p) => p.id);
  assert.doesNotThrow(() => validateSkills(normalizeSkills(skillsRaw), ids, "content/skills.json"));
});
