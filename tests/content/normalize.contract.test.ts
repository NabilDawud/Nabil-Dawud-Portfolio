import test from "node:test";
import assert from "node:assert";
import fs from "node:fs";
import path from "node:path";
import legacy from "../fixtures/legacy-content.json";
import {
  normalizeProject,
  normalizeJourney,
  normalizeCertifications,
  normalizeSkills,
} from "@/lib/content/normalize";

const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v));

test("normalizeProject turns dashboard output into the site's project shape", () => {
  // What Keystatic writes for a project with no repo, no CI, no disclaimers, no diagram
  const fromDashboard = {
    slug: "orbit",
    title: { en: "Orbit", ar: "أوربت" },
    links: { liveDemo: "https://example.com", github: null, cicd: null },
    disclaimers: { en: [], ar: [] },
    period: { en: "", ar: "" },
    homeOrder: null,
    diagram: "none",
  };
  assert.deepStrictEqual(normalizeProject(fromDashboard), {
    id: "orbit",
    slug: "orbit",
    title: { en: "Orbit", ar: "أوربت" },
    links: { liveDemo: "https://example.com" },
    homeOrder: null,
    diagram: null,
  });
});

test("normalizeProject: Keystatic omits empty integers, so a missing homeOrder means null", () => {
  // Real dashboard save observed 2026-12-21: `"homeOrder": null` was dropped from the file
  const saved = { slug: "orbit", order: 4, diagram: "none" };
  const out = normalizeProject(saved) as Record<string, unknown>;
  assert.strictEqual(out.homeOrder, null);
  assert.ok("homeOrder" in out);
});

test("normalizeProject keeps real values and does not mutate its input", () => {
  const input = {
    slug: "meshwar",
    links: { github: "https://github.com/x/y" },
    disclaimers: { en: ["Only EN"], ar: [] },
    period: { en: "2024", ar: "" },
    diagram: "mishwar",
  };
  const before = clone(input);
  const out = normalizeProject(input) as Record<string, unknown>;
  assert.deepStrictEqual(input, before, "input must not be mutated");
  assert.deepStrictEqual(out.disclaimers, { en: ["Only EN"], ar: [] });
  assert.deepStrictEqual(out.period, { en: "2024", ar: "" });
  assert.strictEqual(out.diagram, "mishwar");
  assert.strictEqual(out.id, "meshwar");
});

test("normalizeJourney and normalizeCertifications drop empty optional fields", () => {
  const journey = normalizeJourney({
    entries: [
      {
        id: "x",
        role: { en: "", ar: "" },
        disclaimer: { en: "", ar: "" },
        title: { en: "T", ar: "ت" },
      },
    ],
  }) as { entries: Record<string, unknown>[] };
  assert.deepStrictEqual(journey.entries[0], { id: "x", title: { en: "T", ar: "ت" } });

  const certs = normalizeCertifications({
    items: [
      {
        id: "c",
        hours: null,
        verifyUrl: null,
        grade: { en: "", ar: "" },
        trainingCenter: { en: "", ar: "" },
        verified: true,
      },
    ],
  }) as { items: Record<string, unknown>[] };
  assert.deepStrictEqual(certs.items[0], { id: "c", verified: true });
});

test("Keystatic omits empty strings inside en/ar pairs ({} or one side missing)", () => {
  // Real dashboard save observed 2026-12-21: empty optional pairs were written as {}
  const journey = normalizeJourney({
    entries: [
      { id: "a", title: { en: "T" }, role: {}, disclaimer: {}, highlights: { en: ["x"] } },
    ],
  }) as { entries: Record<string, unknown>[] };
  assert.deepStrictEqual(journey.entries[0], {
    id: "a",
    title: { en: "T", ar: "" },
    highlights: { en: ["x"], ar: [] },
  });

  const project = normalizeProject({
    slug: "p",
    title: { ar: "عنوان" },
    overview: {},
    period: {},
    disclaimers: {},
    keyFeatures: { ar: ["ميزة"] },
  }) as Record<string, unknown>;
  assert.deepStrictEqual(project.title, { en: "", ar: "عنوان" });
  assert.deepStrictEqual(project.overview, { en: "", ar: "" });
  assert.deepStrictEqual(project.keyFeatures, { en: [], ar: ["ميزة"] });
  assert.ok(!("period" in project) && !("disclaimers" in project), "empty optional pairs are dropped");

  const certs = normalizeCertifications({
    items: [{ id: "c", title: { en: "C" }, grade: {}, trainingCenter: {}, dateRange: {} }],
  }) as { items: Record<string, unknown>[] };
  assert.deepStrictEqual(certs.items[0], { id: "c", title: { en: "C", ar: "" } });

  const skills = normalizeSkills({
    groups: [{ id: "g", title: { en: "G" }, description: {}, skills: [] }],
    aiWorkflowTools: [{ name: "T", category: {}, description: { ar: "و" }, tasks: {} }],
  }) as { groups: Record<string, unknown>[]; aiWorkflowTools: Record<string, unknown>[] };
  assert.deepStrictEqual(skills.groups[0].description, { en: "", ar: "" });
  assert.deepStrictEqual(skills.aiWorkflowTools[0].tasks, { en: [], ar: [] });
  assert.deepStrictEqual(skills.aiWorkflowTools[0].description, { en: "", ar: "و" });
});

test("normalizeSkills drops empty verifiedInProjects lists and empty Arabic names", () => {
  const skills = normalizeSkills({
    groups: [{ id: "g", skills: [{ name: "PHP", nameAr: "", level: "core", verifiedInProjects: [] }] }],
    aiWorkflowTools: [],
  }) as { groups: { skills: Record<string, unknown>[] }[] };
  assert.deepStrictEqual(skills.groups[0].skills[0], { name: "PHP", level: "core" });
});

test("normalizing today's content is a no-op on the rendered shapes", () => {
  assert.deepStrictEqual(
    normalizeSkills({ groups: legacy.skillGroups, aiWorkflowTools: legacy.aiWorkflowTools }),
    { groups: legacy.skillGroups, aiWorkflowTools: legacy.aiWorkflowTools }
  );
  assert.deepStrictEqual(normalizeJourney({ entries: legacy.journeyEntries }), {
    entries: legacy.journeyEntries,
  });
  assert.deepStrictEqual(normalizeCertifications({ items: legacy.certifications }), {
    items: legacy.certifications,
  });

  const dir = path.join(process.cwd(), "content", "projects");
  // Only the migrated projects have a legacy counterpart; later ones are free to exist.
  for (const legacyProject of legacy.projects) {
    const raw = JSON.parse(fs.readFileSync(path.join(dir, `${legacyProject.slug}.json`), "utf8"));
    const out = normalizeProject(raw) as Record<string, unknown>;
    assert.strictEqual(out.id, raw.slug);
    assert.deepStrictEqual(out.links, legacyProject.links);
  }
});

test("A draft exactly as the dashboard saved it loads; publishing it unfinished fails clearly", async () => {
  // tests/fixtures/keystatic-saved-draft.json was written by the Keystatic UI on 2026-12-21
  const { validateProject } = await import("@/lib/content/validate");
  const saved = JSON.parse(
    fs.readFileSync(path.join("tests", "fixtures", "keystatic-saved-draft.json"), "utf8")
  );
  const draft = validateProject(normalizeProject(saved), "draft.json");
  assert.strictEqual(draft.published, false);
  assert.strictEqual(draft.id, "dashboard-draft-probe");
  assert.deepStrictEqual(draft.title, { en: "Draft Probe", ar: "" });

  assert.throws(
    () => validateProject(normalizeProject({ ...saved, published: true }), "draft.json"),
    /draft\.json.*title\.ar must not be empty/
  );
});

test("A picture nobody uploaded is dropped; an uploaded one keeps its description", () => {
  const out = normalizeProject({
    slug: "p",
    cover: { alt: {} },
    phone: { image: "/assets/projects/p/phone/image.png", imageAr: null, alt: { en: "A phone" } },
  }) as Record<string, unknown>;
  assert.ok(!("cover" in out));
  assert.deepStrictEqual(out.phone, { image: "/assets/projects/p/phone/image.png", alt: { en: "A phone", ar: "" } });

  const certs = normalizeCertifications({ items: [{ id: "c", image: null }] }) as { items: Record<string, unknown>[] };
  assert.ok(!("image" in certs.items[0]));
});

test("A light position that was left empty is dropped", () => {
  const image = "/assets/projects/p/cover/image.png";
  const light = (value: unknown) =>
    (normalizeProject({ slug: "p", cover: { image, alt: {}, light: value } }) as { cover: { light?: unknown } }).cover.light;
  assert.strictEqual(light({ x: null, y: null }), undefined);
  assert.strictEqual(light({ x: 20 }), undefined);
  assert.deepStrictEqual(light({ x: 20, y: 0 }), { x: 20, y: 0 });
});

test("normalizeCertifications cleans groups, and drops the empty list of a single certificate", () => {
  const { items } = normalizeCertifications({
    items: [
      { id: "single", totalParts: null, parts: [] },
      { id: "group", totalParts: 24, parts: [{ title: { en: "A" }, hours: null, dateRange: {}, image: "/a.webp" }] },
    ],
  }) as { items: Record<string, unknown>[] };
  assert.deepStrictEqual(items, [
    { id: "single" },
    { id: "group", totalParts: 24, parts: [{ title: { en: "A", ar: "" }, image: "/a.webp" }] },
  ]);
});
