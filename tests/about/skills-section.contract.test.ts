import test from "node:test";
import assert from "node:assert";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { SkillsSection } from "@/components/about";
import { focusAreas } from "@/data/focus";
import { projects } from "@/data/projects";
import { skillGroups } from "@/data/skills";
import { LanguageProvider } from "@/i18n";

type ProviderProps = React.ComponentProps<typeof LanguageProvider>;

const frontend = skillGroups.find((group) => group.id === "frontend")!;

test("Backend comes first; React and the front end are an addition to it", () => {
  assert.strictEqual(skillGroups[0].id, "backend");
  assert.strictEqual(focusAreas[0].id, "backend");
  assert.deepStrictEqual(frontend.skills.slice(0, 3).map((skill) => skill.name), ["React", "TypeScript", "Inertia.js"]);
  const area = focusAreas.find((a) => a.id === "fullstack")!;
  assert.match(area.title.en + area.description.en, /React/);
  assert.match(area.title.ar + area.description.ar, /React/);
});

test("Every project behind React, TypeScript and Inertia.js really uses it", () => {
  // Next.js is a React framework.
  const proof = { React: /^(React|Next\.js)/, TypeScript: /^TypeScript/, "Inertia.js": /^Inertia/ };
  for (const [name, pattern] of Object.entries(proof)) {
    const slugs = frontend.skills.find((skill) => skill.name === name)?.verifiedInProjects ?? [];
    assert.ok(slugs.length > 0, `${name} is proven by a project`);
    for (const slug of slugs) {
      const stack = projects.find((project) => project.slug === slug)!.techStack;
      assert.ok(stack.some((tech) => pattern.test(tech)), `${slug} uses ${name}`);
    }
  }
});

test("The about page lists every skill, backend first, in both languages", () => {
  for (const locale of ["en", "ar"] as const) {
    const html = renderToStaticMarkup(
      React.createElement(LanguageProvider, { initialLocale: locale } as ProviderProps, React.createElement(SkillsSection))
    ).replaceAll("&amp;", "&");
    const at = skillGroups.map((group) => html.indexOf(group.title[locale]));
    assert.ok(at.every((position) => position > 0), "every group has its title");
    assert.deepStrictEqual(at, [...at].sort((a, b) => a - b), "in the order of the content");
    for (const skill of skillGroups.flatMap((group) => group.skills)) {
      const name = locale === "ar" ? (skill.nameAr ?? skill.name) : skill.name;
      assert.ok(html.includes(`>${name}<`), name);
      // "SQLite للاختبارات" starts in English, so its direction can't be guessed from the first letter.
      if (locale === "ar" && skill.nameAr) assert.ok(html.includes(` dir="rtl">${name}<`), `${name} reads right to left`);
    }
  }
});

test("A skill that is a phrase, not a product name, has an Arabic name", () => {
  const phrase = /\b(Authentication|Access|Workflows|Design|for|and|automated)\b/;
  for (const skill of skillGroups.flatMap((group) => group.skills)) {
    if (phrase.test(skill.name)) assert.match(skill.nameAr ?? "", /[\u0600-\u06FF]/, skill.name);
  }
});
