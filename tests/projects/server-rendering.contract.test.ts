import test from "node:test";
import assert from "node:assert";
import fs from "node:fs";
import React from "react";
import { renderToString } from "react-dom/server";
import { LanguageProvider } from "@/i18n";
import { enDictionary } from "@/i18n/dictionaries/en";
import { getAllProjects, getProjectBySlug, getAdjacentProjects } from "@/lib/content/projects";
import { CaseStudyView, ProjectsDirectoryView } from "@/components/projects";

/**
 * `useSearchParams()` in a statically prerendered page makes everything up to
 * the nearest <Suspense> render only in the browser. Case studies and the
 * directory were shipping empty HTML because of it (found 2026-12-21). The
 * views must be pure and the pages must use them as the Suspense fallback, so
 * the full content is in the server HTML.
 */

const read = (p: string) => fs.readFileSync(p, "utf8");

type ProviderProps = React.ComponentProps<typeof LanguageProvider>;
const withLocale = (locale: "en" | "ar", child: React.ReactElement) =>
  React.createElement(LanguageProvider, { initialLocale: locale } as ProviderProps, child);

test("Case study and directory views do not read the URL themselves", () => {
  for (const file of [
    "src/components/projects/CaseStudyView.tsx",
    "src/components/projects/ProjectsDirectoryView.tsx",
    "src/components/projects/CaseStudyHeader.tsx",
    "src/components/projects/CaseStudyNav.tsx",
    "src/components/projects/ProjectsDirectoryCard.tsx",
  ]) {
    assert.doesNotMatch(read(file), /useSearchParams/, `${file} must not call useSearchParams`);
  }
});

test("Pages render the full view as the Suspense fallback", () => {
  const caseStudy = read("src/app/[locale]/projects/[slug]/page.tsx");
  assert.match(caseStudy, /fallback=\{\s*<CaseStudyView[\s\S]*?fromParam=\{null\}/);
  const directory = read("src/app/[locale]/projects/page.tsx");
  assert.match(directory, /fallback=\{\s*<ProjectsDirectoryView[\s\S]*?activeCategory="all"/);
});

test("The fallback views server-render the real content in both languages", () => {
  const project = getProjectBySlug("meshwar")!;
  const adjacent = getAdjacentProjects("meshwar")!;
  for (const locale of ["en", "ar"] as const) {
    const html = renderToString(
      withLocale(locale, React.createElement(CaseStudyView, { project, adjacent, fromParam: null, signals: null }))
    );
    assert.ok(html.includes(project.overview[locale].slice(0, 40)), `${locale} case study overview is in the HTML`);
    assert.ok(html.includes(project.problem[locale].slice(0, 40)), `${locale} case study problem is in the HTML`);
  }

  const projects = getAllProjects();
  const html = renderToString(
    withLocale("en", React.createElement(ProjectsDirectoryView, { projects, activeCategory: "all" }))
  );
  for (const p of projects) {
    assert.ok(html.includes(p.title.en), `directory HTML lists ${p.slug}`);
  }
});

test("A project without challenges or lessons shows no empty box for them", () => {
  const full = getProjectBySlug("meshwar")!;
  const adjacent = getAdjacentProjects("meshwar")!;
  const none = { en: [], ar: [] };
  const render = (project: typeof full) =>
    renderToString(withLocale("en", React.createElement(CaseStudyView, { project, adjacent, fromParam: null, signals: null })));
  const { challengesTitle, lessonsTitle } = enDictionary.projects.caseStudy;

  assert.ok(render(full).includes(lessonsTitle));
  const noLessons = render({ ...full, lessonsLearned: none });
  assert.ok(noLessons.includes(challengesTitle));
  assert.ok(!noLessons.includes(lessonsTitle));
  assert.ok(!render({ ...full, lessonsLearned: none, challenges: none }).includes(challengesTitle));
});
