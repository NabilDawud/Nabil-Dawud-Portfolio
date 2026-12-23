import test from "node:test";
import assert from "node:assert";
import legacy from "../fixtures/legacy-content.json";
import {
  ContentValidationError,
  validateProject,
  validateProjectSet,
  validateSkills,
  validateJourney,
  validateCertifications,
  validateProfile,
} from "@/lib/content/validate";

type AnyRecord = Record<string, unknown>;

const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v));

function validProject(overrides: AnyRecord = {}): AnyRecord {
  return {
    ...clone(legacy.projects[0]),
    published: true,
    order: 1,
    homeOrder: 1,
    team: false,
    updatedAt: "2026-11-01",
    diagram: "mishwar",
    ...overrides,
  };
}

function expectInvalid(raw: unknown, fieldHint: RegExp) {
  assert.throws(
    () => validateProject(raw, "content/projects/x.json"),
    (err: unknown) => {
      assert.ok(err instanceof ContentValidationError, "must throw ContentValidationError");
      assert.match(err.message, /content\/projects\/x\.json/);
      assert.match(err.message, fieldHint);
      return true;
    }
  );
}

test("validateProject: a complete published project passes and keeps its data", () => {
  const raw = validProject();
  const project = validateProject(raw, "content/projects/meshwar.json");
  assert.deepStrictEqual(project, raw);
});

test("validateProject: published projects reject broken fields", () => {
  const p = validProject();
  expectInvalid({ ...p, title: { en: "Mishwar", ar: "" } }, /title\.ar/);
  expectInvalid({ ...p, slug: "Bad_Slug", id: "Bad_Slug" }, /slug/);
  expectInvalid({ ...p, id: "other" }, /id/);
  expectInvalid({ ...p, status: "amazing" }, /status/);
  expectInvalid({ ...p, category: "games" }, /category/);
  expectInvalid({ ...p, links: { github: "git@github.com:x/y.git" } }, /links\.github/);
  expectInvalid({ ...p, links: { liveDemo: "http://insecure.example" } }, /links\.liveDemo/);
  expectInvalid(
    { ...p, overview: { en: "Mail me at someone@example.com", ar: "تواصل" } },
    /email/i
  );
  expectInvalid({ ...p, homeOrder: "1" }, /homeOrder/);
  expectInvalid({ ...p, updatedAt: "Nov 2026" }, /updatedAt/);
  expectInvalid({ ...p, diagram: "unknown" }, /diagram/);
  expectInvalid({ ...p, keyFeatures: { en: ["a"], ar: [""] } }, /keyFeatures\.ar/);
});

test("validateProject: drafts may be partial but must keep the structure", () => {
  const draft = validProject({
    published: false,
    status: "pending-verification",
    title: { en: "New thing", ar: "" },
    overview: { en: "", ar: "" },
    challenges: { en: [], ar: [] },
  });
  assert.doesNotThrow(() => validateProject(draft, "content/projects/x.json"));

  expectInvalid({ ...draft, title: "New thing" }, /title/);
  expectInvalid({ ...draft, published: "no" }, /published/);
});

test("validateProjectSet: duplicate ids and clashing homeOrder are rejected", () => {
  const a = validateProject(validProject(), "a.json");
  const b = validateProject(
    validProject({ id: "other", slug: "other", order: 2, homeOrder: 2 }),
    "b.json"
  );
  assert.doesNotThrow(() => validateProjectSet([a, b]));
  assert.throws(() => validateProjectSet([a, clone(a)]), /duplicate/i);
  assert.throws(
    () => validateProjectSet([a, { ...b, homeOrder: 1 }]),
    /homeOrder/
  );
  // A draft sharing a homeOrder with a published project is fine
  assert.doesNotThrow(() =>
    validateProjectSet([a, { ...b, homeOrder: 1, published: false }])
  );
});

test("validateSkills: shape, and verifiedInProjects must reference known projects", () => {
  const raw = { groups: clone(legacy.skillGroups), aiWorkflowTools: clone(legacy.aiWorkflowTools) };
  const ids = legacy.projects.map((p) => p.id);
  assert.deepStrictEqual(validateSkills(raw, ids, "content/skills.json"), raw);
  assert.doesNotThrow(() => validateSkills(raw, null, "content/skills.json"));

  const broken = clone(raw);
  broken.groups[0].skills[0].verifiedInProjects = ["ghost-project"];
  assert.throws(() => validateSkills(broken, ids, "content/skills.json"), /ghost-project/);

  const badLevel = clone(raw) as AnyRecord & { groups: AnyRecord[] };
  (badLevel.groups[0].skills as AnyRecord[])[0].level = "guru";
  assert.throws(() => validateSkills(badLevel, ids, "content/skills.json"), /level/);

  const arabicName = (value: unknown) => {
    const copy = clone(raw) as AnyRecord & { groups: AnyRecord[] };
    (copy.groups[0].skills as AnyRecord[])[0].nameAr = value;
    return () => validateSkills(copy, ids, "content/skills.json");
  };
  assert.doesNotThrow(arabicName("تصميم قواعد البيانات"));
  assert.throws(arabicName(""), /nameAr/);
});

test("validateJourney and validateCertifications: duplicate ids and missing languages fail", () => {
  const journey = { entries: clone(legacy.journeyEntries) };
  assert.deepStrictEqual(validateJourney(journey, "content/journey.json"), journey);

  const dupJourney = { entries: [journey.entries[0], journey.entries[0]] };
  assert.throws(() => validateJourney(dupJourney, "content/journey.json"), /duplicate/i);

  const noArabic = clone(journey);
  (noArabic.entries[0].title as AnyRecord).ar = "";
  assert.throws(() => validateJourney(noArabic, "content/journey.json"), /title\.ar/);

  const certs = { items: clone(legacy.certifications) };
  assert.deepStrictEqual(validateCertifications(certs, "content/certifications.json"), certs);
  const dupCerts = { items: [certs.items[0], certs.items[0]] };
  assert.throws(() => validateCertifications(dupCerts, "content/certifications.json"), /duplicate/i);

  const noDate = clone(certs);
  delete (noDate.items[0] as { dateRange?: unknown }).dateRange;
  assert.doesNotThrow(() => validateCertifications(noDate, "content/certifications.json"), "some certificates show no date");

  const withLink = (verifyUrl: unknown) => ({ items: [{ ...clone(certs.items[0]), verifyUrl }] });
  assert.doesNotThrow(() => validateCertifications(withLink("https://example.org/?id=A-1"), "content/certifications.json"));
  for (const bad of ["http://example.org", "example.org", "javascript:alert(1)", ""]) {
    assert.throws(() => validateCertifications(withLink(bad), "content/certifications.json"), /items\[0\]\.verifyUrl/);
  }
});

test("Pictures need an address under /assets and a description in both languages", () => {
  const alt = { en: "A screen", ar: "شاشة" };
  const image = "/assets/projects/x/cover/image.webp";
  assert.doesNotThrow(() => validateProject(validProject({ cover: { image, alt } }), "a.json"));
  expectInvalid(validProject({ cover: { image, alt: { en: "A screen", ar: "" } } }), /cover\.alt\.ar/);
  expectInvalid(validProject({ cover: { image: "https://example.com/a.png", alt } }), /cover\.image/);
  expectInvalid(validProject({ phone: { image: "/assets/../secret.png", alt } }), /phone\.image/);
  expectInvalid(validProject({ phone: { image, imageAr: "/assets/a.pdf", alt } }), /phone\.imageAr/);

  assert.throws(() => validateProfile({ portrait: { image, alt: { en: "", ar: "x" } } }, "profile.json"), /portrait\.alt\.en/);
  assert.throws(() => validateProfile({}, "profile.json"), /portrait/);
});

test("The light position is a percentage, and a storefront needs both pictures", () => {
  const alt = { en: "A screen", ar: "شاشة" };
  const picture = { image: "/assets/projects/x/cover/image.webp", alt };
  assert.doesNotThrow(() => validateProject(validProject({ cover: { ...picture, light: { x: 0, y: 100 } } }), "a.json"));
  expectInvalid(validProject({ cover: { ...picture, light: { x: 101, y: 5 } } }), /cover\.light/);
  expectInvalid(validProject({ diagram: "storefront", cover: picture }), /storefront/);
  assert.doesNotThrow(() => validateProject(validProject({ diagram: "storefront", cover: picture, phone: picture }), "a.json"));
});

test("validateCertifications: groups need complete certificates", () => {
  const part = { title: { en: "A", ar: "أ" }, image: "/assets/certificates/items/0/parts/0/image.webp" };
  const check = (over: object) =>
    validateCertifications(
      { items: [{ id: "g", title: part.title, issuer: part.title, verified: true, parts: [part], ...over }] },
      "content/certifications.json"
    );
  assert.doesNotThrow(() => check({ totalParts: 24 }));
  assert.throws(() => check({ parts: [{ title: part.title }] }), /items\[0\]\.parts\[0\]\.image/);
  assert.throws(() => check({ parts: [{ ...part, title: { en: "A", ar: "" } }] }), /parts\[0\]\.title\.ar/);
  assert.throws(() => check({ parts: [part, part], totalParts: 1 }), /totalParts is smaller/);
});
