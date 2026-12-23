import test from "node:test";
import assert from "node:assert";
import fs from "node:fs";
import path from "node:path";
import { personalBrand, cvConfig } from "@/data/personal";
import { profile } from "@/data/profile";
import { HeroSection } from "@/components/home/HeroSection";

test("Task 1: Hero contract and component exports", () => {
  // 1. Data model integrity
  assert.ok(personalBrand.name.en.length > 0);
  assert.ok(personalBrand.name.ar.length > 0);
  assert.ok(personalBrand.socials.github.startsWith("https://github.com/"));
  assert.ok(personalBrand.socials.linkedin.startsWith("https://linkedin.com/"));

  // 2. CV configuration integrity
  assert.strictEqual(cvConfig.isAvailable, false);
  assert.strictEqual(cvConfig.statusMessage.en, "CV available upon request");
  assert.strictEqual(cvConfig.statusMessage.ar, "السيرة الذاتية متاحة عند الطلب");

  // 3. Components must be functions
  assert.strictEqual(typeof HeroSection, "function");

  // 4. Hero portrait asset contract
  const portraitPath = path.join(process.cwd(), "public", profile.portrait.image);
  assert.strictEqual(fs.existsSync(portraitPath), true, "The portrait in content/profile.json must exist");
  assert.ok(profile.portrait.alt.en.length > 0);
  assert.ok(profile.portrait.alt.ar.length > 0);
});
