import test from "node:test";
import assert from "node:assert";
import {
  getAllCertifications,
  getCertificationById,
  getCertificateCover,
  getCertificateSlides,
} from "@/data/certifications-helpers";
import { enDictionary } from "@/i18n/dictionaries/en";
import { arDictionary } from "@/i18n/dictionaries/ar";

test("Task 1: Certifications data helpers and dictionary contracts", () => {
  // 1. The two main certificates come first, and every certificate has its own topic
  const all = getAllCertifications();
  assert.strictEqual(all[0].id, "web-dev-diploma");
  assert.strictEqual(all[1].id, "bbd-backend-training");
  assert.strictEqual(new Set(all.map((c) => c.title.en)).size, all.length);

  // 2. getCertificationById
  const webDev = getCertificationById("web-dev-diploma");
  assert.ok(webDev, "web-dev-diploma must exist");
  assert.strictEqual(webDev.id, "web-dev-diploma");
  assert.strictEqual(webDev.hours, 230);
  assert.strictEqual(webDev.verified, true);

  const bbd = getCertificationById("bbd-backend-training");
  assert.ok(bbd, "bbd-backend-training must exist");
  assert.strictEqual(bbd.id, "bbd-backend-training");
  assert.strictEqual(bbd.verified, true);

  const nonExistent = getCertificationById("non-existent-id");
  assert.strictEqual(nonExistent, undefined);

  // 3. The viewer shows every document, and a group gives one slide per certificate
  const slides = getCertificateSlides();
  assert.strictEqual(slides.length, all.reduce((n, c) => n + (c.parts?.length ?? 1), 0));
  assert.strictEqual(new Set(slides.map((s) => s.key)).size, slides.length);
  for (const cert of all.filter((c) => c.parts)) {
    const own = slides.filter((s) => s.group?.title.en === cert.title.en);
    assert.deepStrictEqual(own.map((s) => s.image), cert.parts!.map((p) => p.image));
    assert.deepStrictEqual(own.map((s) => s.group!.number), own.map((_, i) => i + 1));
    assert.ok(own.every((s) => s.issuer.en === cert.issuer.en));
    assert.strictEqual(getCertificateCover(cert), cert.parts![0].image, "the first one stands for the group");
  }

  // 4. Bilingual dictionary parity for About page
  const requiredAboutKeys = [
    "sectionBadge",
    "sectionTitle",
    "sectionSubtitle",
    "degreeTitle",
    "universityName",
    "facultyName",
    "gradeLabel",
    "gradeValue",
    "curriculumTitle",
    "curriculumDescription",
    "tawjihiTitle",
    "tawjihiScore",
    "tawjihiContext",
    "openFullSize",
    "certificateNumber",
    "certificateCount",
    "coursesCompleted",
    "certificationsTitle",
    "certificationsSubtitle",
    "viewCertificate",
    "verifyCertificate",
    "closeLightbox",
    "illustrativeFallbackNotice",
    "pendingScanNotice",
    "aiWorkflowTitle",
    "aiWorkflowSubtitle",
    "aiWorkflowDescription",
    "beyondCodeTitle",
    "beyondCodeText",
  ];

  for (const key of requiredAboutKeys) {
    assert.ok(
      (enDictionary.about as Record<string, unknown>)[key],
      `English dictionary missing about key: ${key}`
    );
    assert.ok(
      (arDictionary.about as Record<string, unknown>)[key],
      `Arabic dictionary missing about key: ${key}`
    );
  }

  // 5. Degree title strictly "Computer Systems Engineering" (no unverified Bachelor of Science)
  assert.strictEqual(enDictionary.about.degreeTitle, "Computer Systems Engineering");
  assert.strictEqual(arDictionary.about.degreeTitle, "هندسة أنظمة الحاسوب");

  // 6. Grade strictly 91.44% and Excellent (no unsupported honors wording)
  assert.strictEqual(enDictionary.about.gradeValue, "91.44% — Excellent");
  assert.strictEqual(arDictionary.about.gradeValue, "91.44% — ممتاز");

  // 7. Tawjihi score 99.1%
  assert.strictEqual(enDictionary.about.tawjihiScore, "99.1%");
  assert.strictEqual(arDictionary.about.tawjihiScore, "99.1%");
});
