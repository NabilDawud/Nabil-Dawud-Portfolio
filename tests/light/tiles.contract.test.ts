import test from "node:test";
import assert from "node:assert";
import fs from "node:fs";
import path from "node:path";
import React from "react";
import { renderToString } from "react-dom/server";
import { dust } from "@/components/light/motes";
import { HeroSection } from "@/components/home/HeroSection";
import { ProjectTile } from "@/components/projects/ProjectTile";
import { profile } from "@/data/profile";
import type { Project } from "@/data/types";
import { LanguageProvider } from "@/i18n";
import { getAllProjects } from "@/lib/content/projects";

type ProviderProps = React.ComponentProps<typeof LanguageProvider>;
const render = (locale: "en" | "ar", child: React.ReactElement) =>
  renderToString(React.createElement(LanguageProvider, { initialLocale: locale } as ProviderProps, child));
const tile = (project: Project, locale: "en" | "ar" = "en", fromFilter?: string) =>
  render(locale, React.createElement(ProjectTile, { project, fromFilter }));

const projects = getAllProjects();

test("A tile links to its project in the visitor's language", () => {
  for (const project of projects) {
    assert.ok(tile(project).includes(`href="/projects/${project.slug}"`), project.slug);
    assert.ok(tile(project, "ar").includes(`href="/ar/projects/${project.slug}"`), project.slug);
    assert.ok(tile(project, "ar", "flagship").includes(`href="/ar/projects/${project.slug}?from=flagship"`), project.slug);
  }
});

test("The dark half of a tile is silent for screen readers and the lit half is described", () => {
  for (const project of projects.filter((p) => p.cover && p.diagram !== "approvals")) {
    const html = tile(project);
    const alts = [...html.matchAll(/<img[^>]*alt="([^"]*)"/g)].map((match) => match[1]);
    assert.deepStrictEqual(alts.map((alt) => alt.length > 0), [false, true], project.slug);
    assert.match(html, /api%2Fpictures%2Fnight|api\/pictures\/night/);
  }
});

test("A project without pictures still gets a complete tile", () => {
  const { cover, phone, ...rest } = projects[0];
  assert.ok(cover || phone, "the sample has a picture to remove");
  const html = tile({ ...rest, diagram: null });
  assert.ok(!html.includes("tile-picture"));
  assert.ok(html.includes(rest.title.en));
});

test("The hero HTML has the headline and the described photo, in both languages", () => {
  for (const locale of ["en", "ar"] as const) {
    const html = render(locale, React.createElement(HeroSection));
    assert.match(html, /<h1/);
    assert.ok(html.includes(profile.portrait.alt[locale]));
    assert.ok(html.includes(`/api/pictures/portrait/${locale}`));
  }
});

test("The dust is the same on the server and in the browser", () => {
  assert.deepStrictEqual(dust(30, 7), dust(30, 7));
  assert.ok(dust(30, 7).every(({ x, y, opacity }) => x >= 0 && x <= 1 && y >= 0 && y <= 1 && opacity < 1));
});

test("Components never name a project", () => {
  const files = fs
    .readdirSync(path.resolve("src/components"), { recursive: true, encoding: "utf8" })
    .filter((file) => file.endsWith(".tsx") || file.endsWith(".ts"));
  for (const file of files) {
    const source = fs.readFileSync(path.resolve("src/components", file), "utf8");
    for (const { slug } of projects) {
      assert.ok(!new RegExp(`["'\`/]${slug}["'\`]`).test(source), `${file} must not name "${slug}"`);
    }
  }
});
