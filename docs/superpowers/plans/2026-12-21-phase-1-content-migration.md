# Phase 1: Content Migration — Implementation Plan

**Spec:** `docs/superpowers/specs/2026-12-21-content-dashboard-and-automation-design.md` (sections 4.1 to 4.3 and 5)
**Goal:** Move projects, skills, journey and certifications from TypeScript into `content/*.json`, read through a validated loader, and remove every hard-coded project ID. **The site must look exactly the same afterwards.**
**Branch:** `feat/content-migration`, cut from `main` after the approved docs are committed.
**Out of scope:** Keystatic (phase 2), GitHub signals (phase 3).

Before writing framework code, read: `node_modules/next/dist/docs/01-app/03-api-reference/05-config/01-next-config-js/output.md` (`outputFileTracingIncludes`).

---

## Task 1: Freeze the current content as a test fixture

**Why:** this is the proof that the migration changes nothing visible.

- Create `scripts/snapshot-legacy-content.ts`. It imports `projects`, `skillGroups`, `aiWorkflowTools`, `journeyEntries` and `certifications` from the current TS modules and writes `tests/fixtures/legacy-content.json` as `JSON.parse(JSON.stringify(...))`, which drops `undefined` the same way JSON storage will.
- Run: `npx tsx scripts/snapshot-legacy-content.ts`
- Check the fixture: 5 projects, every skill group, journey entry and certification.
- Delete the script. The fixture is the artifact.
- Commit: `test(content): snapshot legacy content before JSON migration`

## Task 2: Add the new project fields to the types

File: `src/data/types.ts`

```ts
export type ProjectDiagram = "mishwar";

export interface Project {
  // ...existing fields unchanged...
  published: boolean;
  order: number;            // directory order and prev/next links, ascending
  homeOrder: number | null; // home "Selected Work" slot, ascending; null = not on home
  team: boolean;            // replaces the hard-coded masar/orbit checks
  updatedAt: string;        // ISO date (YYYY-MM-DD), used by the sitemap
  diagram: ProjectDiagram | null;
}
```

Also add the singleton file shapes: `SkillsContent { groups: SkillGroup[]; aiWorkflowTools: AIWorkflowTool[] }`, `JourneyContent { entries: JourneyEntry[] }`, `CertificationsContent { items: Certification[] }`.

`tsc` will now fail in `projects.ts`. That's expected and fixed by task 4.

## Task 3: Validator (TDD)

**Test first:** `tests/content/validate.contract.test.ts`

- A valid published project passes.
- These published projects fail, each with an error naming the field: empty `title.ar`; slug `Bad_Slug`; `id !== slug`; unknown `status`; unknown `category`; `links.github = "git@github.com:x/y.git"`; `links.liveDemo = "http://..."` (not https); any string containing an email address; `homeOrder` that isn't a number or `null`; `updatedAt` that isn't `YYYY-MM-DD`.
- A draft (`published: false`) with empty narrative fields passes; a draft with a wrong structure (such as `title` as a string) fails.
- `validateProjectSet`: duplicate IDs fail, and two published projects with the same `homeOrder` fail.
- `validateSkills`: `verifiedInProjects` pointing at an unknown project ID fails.
- `validateJourney` and `validateCertifications`: duplicate IDs fail, and a missing `en` or `ar` fails.

**Implement:** `src/lib/content/validate.ts`. Pure functions with no Node imports, so it's client-safe; the singleton facades run it in the browser bundle too.

```ts
export class ContentValidationError extends Error {
  constructor(public file: string, public issues: string[]) { super(`${file}: ${issues.join("; ")}`); }
}
export function validateProject(raw: unknown, file: string): Project;
export function validateProjectSet(projects: Project[]): void;
export function validateSkills(raw: unknown, projectIds: string[] | null, file: string): SkillsContent;
export function validateJourney(raw: unknown, file: string): JourneyContent;
export function validateCertifications(raw: unknown, file: string): CertificationsContent;
```

The email rule reuses the pattern the existing privacy tests use. Run `npm test -- tests/content/validate.contract.test.ts` (or `npx tsx --test` on that file) and get it green.

## Task 4: Migrate the data to JSON

- One-off script `scripts/migrate-content-to-json.ts`. It reads the current TS modules and writes:
  - `content/projects/<slug>.json`, one per project, keeping field order: `id`, `slug`, `published: true`, `order` (array index + 1), `homeOrder` (`meshwar` 1, `masar` 2, `apartment-marketplace` 3, else `null`), `team` (`true` for `masar` and `orbit`), `updatedAt` (from `projectReleaseDates` in `sitemap.ts`), `diagram` (`"mishwar"` for `meshwar`, else `null`), then every existing field.
  - `content/skills.json` → `{ groups, aiWorkflowTools }`
  - `content/journey.json` → `{ entries }`
  - `content/certifications.json` → `{ items }`
  - JSON is written with 2-space indent and a trailing newline (the format Keystatic writes).
- Run it, check `git diff --stat` (4 singleton and 5 project files), then delete the script.
- Commit: `feat(content): migrate projects, skills, journey, certifications to JSON`

## Task 5: Server loader for projects (TDD)

**Test first:** `tests/content/selection.contract.test.ts`. It uses a temporary directory (`fs.mkdtempSync`) with 3 published projects and 1 draft, and calls the loader with `{ dir }`:

- `getAllProjects()` returns only published projects, sorted by `order`.
- `getProjectBySlug("draft")` is `undefined`.
- `getHomeProjects()` returns projects with a non-null `homeOrder`, sorted by it.
- `getAdjacentProjects()` wraps around and skips drafts.
- A file whose `slug` doesn't match its filename throws `ContentValidationError`.
- An invalid published project throws, with the filename in the message.

**Implement:** `src/lib/content/projects.ts` (Node `fs`, server only):

```ts
const DEFAULT_DIR = path.join(process.cwd(), "content", "projects");
export function loadProjects(opts?: { dir?: string; includeDrafts?: boolean }): Project[]; // memoized per dir in production
export function getAllProjects(opts?): Project[];
export function getProjectBySlug(slug: string, opts?): Project | undefined;
export function getAdjacentProjects(slug: string, opts?): { prev: Project; next: Project } | undefined;
export function getHomeProjects(opts?): Project[];
```

Memoize only when `process.env.NODE_ENV === "production"`, so dashboard edits show up on refresh in dev.

## Task 6: Migration equality test

`tests/content/migration.contract.test.ts`: for each fixture project, `getAllProjects()` contains an entry that deep-equals it once the 6 new fields are removed. The same check covers skills, journey and certifications against their facades. This must pass with no changes to the fixture.

## Task 7: Facades and client-safe helpers

- `src/data/projects.ts` becomes `export const projects = getAllProjects();` plus a comment: *server-only, never import from a client component*. This keeps the existing tests' `import { projects }` working.
- `src/data/index.ts`: remove `export * from "./projects"`. The barrel is imported by client components (`BrandMark`, `Footer`, `MobileNav`, `ContactSidebar`), so it must not pull in `fs`.
- `src/data/skills.ts`, `journey.ts` and `certifications.ts`: `import raw from "../../content/<x>.json"`, run the matching validator with `projectIds = null` (the cross-check runs in the migration test, where projects are available), and re-export under the existing names (`skillGroups`, `aiWorkflowTools`, `journeyEntries`, `certifications`). `certifications-helpers.ts` needs no change.
- `src/data/projects-helpers.ts`: every function becomes pure and takes the list as its first argument. `getAllProjects`, `getProjectBySlug` and `getAdjacentProjects` move to the loader.

  ```ts
  export function filterProjectsByCategory(projects: Project[], category: string): Project[];
  export function getCategoryCount(projects: Project[], category: FilterCategory): number;
  export function isTeamProject(project: Project): boolean { return project.team; }
  // isValidCategory, getSafeBackUrl, ALLOWED_CATEGORIES unchanged
  ```

## Task 8: Components and routes

| File | Change |
| --- | --- |
| `src/app/[locale]/page.tsx` | `const homeProjects = getHomeProjects();` → `<SelectedWorkSection projects={homeProjects} />` |
| `src/components/home/SelectedWorkSection.tsx` | Takes a `projects: Project[]` prop. Layout by position: index 0 → `lg:col-span-8` + `isHero`, index 1 → `lg:col-span-4`, else `lg:col-span-12`. Remove the ID checks |
| `src/app/[locale]/projects/page.tsx` | `<ProjectsDirectoryContent projects={getAllProjects()} />` |
| `src/components/projects/ProjectsDirectoryContent.tsx` | Takes a `projects` prop and passes it to `filterProjectsByCategory` and `getCategoryCount` |
| `src/components/home/ProjectCard.tsx` | Replace the inline team check with `isTeamProject(project)` |
| `src/components/projects/CaseStudyView.tsx` | `const Diagram = project.diagram ? diagrams[project.diagram] : null;`, where `diagrams = { mishwar: MishwarArchitectureDiagram }` |
| `src/app/[locale]/projects/[slug]/page.tsx` | Import from `@/lib/content/projects`. `generateStaticParams` covers published projects only, and drafts return `notFound()` |
| `src/app/sitemap.ts` | Remove `projectReleaseDates`; `lastModified: new Date(project.updatedAt)` |
| `next.config.ts` | `outputFileTracingIncludes: { "/*": ["./content/**/*"] }` |

## Task 9: Update the existing tests

- `tests/projects/data-integrity.contract.test.ts`: replace `projects.length === 5` with "each of the 5 audited slugs exists and `published === true`". Keep every truth constraint.
- `tests/projects/data-helpers.contract.test.ts` and `directory-filtering.contract.test.ts`: pass `getAllProjects()` to the helpers. Counts are derived from the content (for example, `getCategoryCount(all, "all") === all.length`), with a separate check that at least the 5 audited projects are present.
- `tests/projects/case-study-route.contract.test.ts`: static params are `published × 2 locales`, not a fixed 10.
- `tests/home/selected-work.contract.test.ts`: assert that `getHomeProjects()` returns `meshwar`, `masar` and `apartment-marketplace`, in that order.
- Browser tests (`tests/cv/cv-request-ui`, `tests/milestone-8/*`, `tests/browser-qa*.mjs`): `CHROME_PATH = process.env.CHROME_PATH ?? <the newest ~/.cache/ms-playwright/chromium-*/chrome-linux/chrome found>`, falling back to the old Windows path. Replace the hard-coded `OUTPUT_DIR` Windows paths with `process.env.QA_OUTPUT_DIR ?? "tests/.qa-output"` and add that folder to `.gitignore`.

## Task 10: Verify (no claims without evidence)

1. `npx tsc --noEmit`, `npm run lint` and `npm test` all pass, including the 3 browser tests against a running `next dev`.
2. `npx next build` passes, and the route list still prerenders 10 case-study pages.
3. Visual check: before the migration (on `main`) and after it, take full-page screenshots at 1440 px and 390 px of `/`, `/projects`, `/projects/meshwar`, `/projects/masar`, `/ar`, `/ar/projects` and `/ar/projects/orbit`, and compare them. They should differ only in animation timing.
4. Add a draft file `content/projects/zz-draft.json` with `published: false`. It must not appear in the directory, the sitemap or the static params, and `/projects/zz-draft` must 404. Then delete the file.
5. Write the evidence to `docs/superpowers/evidence-matrix-phase-1.md`.

## Task 11: Docs

- `docs/content-guide.md`: replace the "Adding a project" checklist with *copy a JSON file in `content/projects/`, set the fields, run the tests*, and document every new field. Remove the friction items this phase fixed.
- `README.md`: add `content/` to the structure and update the Content section.
- `CLAUDE.md`: note that the facades over `src/data/projects.ts` and `src/lib/content/*` are server-only.
- Commit: `docs: update content guide for JSON content`

---

**Done when:** all of task 10 passes, a new project needs exactly one new file, and `grep -rn '"meshwar"\|"masar"\|"orbit"' src` returns nothing outside comments.

**Next:** phase 2 plan (Keystatic config for these 4 content types, using what the spike found).
