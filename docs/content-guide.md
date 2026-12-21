# Content guide

All site content lives in typed modules under `src/data/`. Nothing is fetched at runtime. Editing content means editing TypeScript, then committing and redeploying.

| File | Contents |
| --- | --- |
| `projects.ts` | Projects and full case studies (the largest file) |
| `skills.ts` | Skill groups, and the AI workflow tools shown on About |
| `journey.ts` | Experience, programs and education timeline |
| `education.ts` | Degree and Tawjihi highlight |
| `certifications.ts` | Certificates (images are placeholders for now) |
| `personal.ts` | Name, title, headline, socials, and `cvConfig` |
| `types.ts` | Schemas for all of the above |

Interface text (button labels, section headings, form copy) is in `src/i18n/dictionaries/en.ts` and `ar.ts`, typed by `src/i18n/types.ts`. Both files must have the same keys.

## Rules

1. **Both languages, always.** Every `Localized` field needs `en` and `ar`. The Arabic should be a real translation, not a copy of the English.
2. **Only claims you can back up.** Pick the project `status` that matches the evidence you have:

   | Status | Meaning |
   | --- | --- |
   | `verified-production` | Live in production, with a public link |
   | `verified-demo` | A working demo is reachable |
   | `verified-code` | The code is verified, but nothing is live |
   | `pending-verification` | Not confirmed yet |
   | `provisional` | Placeholder content |

   Put limits and caveats in `disclaimers`. Team projects say so in `ownership` and `role`.
3. **No email addresses.** No plaintext emails or `mailto:` links anywhere in data or client code. Contact goes through `/api/contact`.
4. **Slugs** are lowercase ASCII with hyphens (`/^[a-z0-9-]+$/`), and `id` equals `slug`.
5. **No private links.** Never link a private repository or an SSH remote. Leave `links.github` as `undefined` for organization repositories you can't share.

## Adding a project

This is more work than it should be: project IDs are hard-coded in several places. Do every step.

1. **`src/data/projects.ts`**: add a `Project` object. Copy an existing entry of the same kind as a template. `featured: true` adds the "Flagship" badge on cards and case studies.
2. **`src/app/sitemap.ts`**: add the slug and its date to `projectReleaseDates`. Without it, `lastModified` falls back to `2026-11-01`.
3. **Home page, "Selected Work"** (`src/components/home/SelectedWorkSection.tsx`): this section shows three hard-coded IDs and ignores `featured`. To show the new project there, edit the list and the per-ID layout branches.
4. **Team projects**: `isTeamProject()` in `src/data/projects-helpers.ts` and the copy in `src/components/home/ProjectCard.tsx` check `ownership` for the word "team" and also hard-code `masar` and `orbit`. Saying "team" in `ownership.en` is enough for a new project.
5. **Skills**: add the project ID to `verifiedInProjects` on each skill it proves in `src/data/skills.ts`.
6. **Category**: one of `flagship`, `backend-api`, `fullstack`, `academic`. Adding a category means changing `ProjectCategory` in `types.ts`, `ALLOWED_CATEGORIES` in `projects-helpers.ts`, and the filter labels in both dictionaries.
7. **Tests**: these assert exactly 5 projects and must be updated:
   - `tests/projects/data-integrity.contract.test.ts`: the expected slugs and the count. Add assertions for the new project's own truth constraints too.
   - `tests/projects/data-helpers.contract.test.ts`
   - `tests/projects/directory-filtering.contract.test.ts`
   - The browser QA scripts `tests/browser-qa-projects.mjs` and `tests/browser-qa-milestone-8.mjs`
8. **Project-specific visuals** (optional): `CaseStudyView.tsx` renders `MishwarArchitectureDiagram` only for `meshwar`. Add a similar component if the project needs one.
9. Check: `npm test`, `npx tsc --noEmit`, `npm run lint`. Then open `/projects/<slug>` and `/ar/projects/<slug>` in the dev server and check both directions on a phone-sized screen.

## Editing other content

- **Skills, journey, certifications**: edit the arrays. IDs must be unique. Some tests under `tests/about/` and `tests/home/` check specific entries.
- **CV**: once the PDF is ready, put it at `public/assets/cv/nabil-dawud-cv.pdf` and set `cvConfig.isAvailable` in `personal.ts`. CV requests currently go to you by email (`/api/cv-request`), and you reply to the requester yourself.
- **Portrait and OG image**: `public/assets/images/`. The site URL is set in three places: `SITE_URL` in `src/lib/seo.ts`, `metadataBase` in `src/app/[locale]/layout.tsx`, and the fallback in `sitemap.ts`.

## Known friction (candidates for automation)

- A new project needs edits in 6+ files, including tests that assert a fixed count.
- `featured` is not what decides the home page selection.
- Nothing updates on its own: GitHub activity, CI status and demo uptime are all static text.
- Content edits need a code change, a commit and a redeploy.
