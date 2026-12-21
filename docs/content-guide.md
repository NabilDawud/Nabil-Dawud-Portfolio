# Content guide

Site content lives in JSON files under `content/`. They are validated every time they load, so `npm run dev`, `npm test` and `next build` all report a broken file by name and field. Nothing is fetched at runtime: change a file, commit, and the next deploy picks it up.

| File | Contents | Read through |
| --- | --- | --- |
| `content/projects/<slug>.json` | One project and its full case study per file | `src/lib/content/projects.ts` (server only) |
| `content/skills.json` | `{ groups, aiWorkflowTools }` | `src/data/skills.ts` |
| `content/journey.json` | `{ entries }`: experience, programs, education timeline | `src/data/journey.ts` |
| `content/certifications.json` | `{ items }` (images are placeholders for now) | `src/data/certifications.ts` |
| `src/data/education.ts` | Degree and Tawjihi highlight (still TypeScript) | |
| `src/data/personal.ts` | Name, title, headline, socials, `cvConfig` (still TypeScript) | |
| `src/data/types.ts` | Schemas for all of the above | |

Validation rules are in `src/lib/content/validate.ts`. Interface text (button labels, section headings, form copy) is in `src/i18n/dictionaries/en.ts` and `ar.ts`, typed by `src/i18n/types.ts`. Both files must have the same keys.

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

1. Copy an existing file in `content/projects/` to `content/projects/<new-slug>.json`. The filename must equal `slug`, and `id` must equal `slug`.
2. Fill in every field in both languages. While `published` is `false`, empty text is allowed, so you can save a half-written draft.
3. Set the placement fields:

   | Field | Meaning |
   | --- | --- |
   | `published` | `false` keeps it out of every page, the directory, the sitemap and the static build (the URL returns 404) |
   | `order` | Position in the directory and in prev/next navigation (ascending) |
   | `homeOrder` | Slot on the home "Selected Work" grid: `1` is the wide hero card, `2` the narrow card beside it, `3` and up are full width. `null` keeps it off the home page. No two published projects may share a number |
   | `featured` | Shows the "Flagship" badge |
   | `team` | Shows the team badge. Set it when you built the project within a team |
   | `updatedAt` | `YYYY-MM-DD`, used as the sitemap's `lastModified` |
   | `diagram` | `"mishwar"` renders `MishwarArchitectureDiagram`; `null` for none. For a new diagram, add a component and register it in `diagrams` in `src/components/projects/CaseStudyView.tsx` and in `ProjectDiagram` in `types.ts` |

4. Add the project's ID to `verifiedInProjects` on each skill it proves in `content/skills.json` (a test checks that these references exist).
5. Category: one of `flagship`, `backend-api`, `fullstack`, `academic`. A new category needs `ProjectCategory` in `types.ts`, `ALLOWED_CATEGORIES` in `src/data/projects-helpers.ts`, the validator list, and filter labels in both dictionaries.
6. Optional: add truth-constraint assertions for the project in `tests/projects/data-integrity.contract.test.ts`, as the audited projects have.
7. Check: `npm test`, `npx tsc --noEmit`, `npm run lint`. Then open `/projects/<slug>` and `/ar/projects/<slug>` in the dev server and check both directions on a phone-sized screen.

The pinned counts in `tests/projects/*` are scoped to the 5 audited projects, so a new project doesn't break them. The two manual QA scripts `tests/browser-qa-projects.mjs` and `tests/browser-qa-milestone-8.mjs` still expect 5 cards; update them when you add a project.

## Editing other content

- **Skills, journey, certifications**: edit the JSON in `content/`. IDs must be unique. Some tests under `tests/about/` and `tests/home/` check specific entries.
- **CV**: once the PDF is ready, put it at `public/assets/cv/nabil-dawud-cv.pdf` and set `cvConfig.isAvailable` in `personal.ts`. CV requests currently go to you by email (`/api/cv-request`), and you reply to the requester yourself.
- **Portrait and OG image**: `public/assets/images/`. The site URL is set in three places: `SITE_URL` in `src/lib/seo.ts`, `metadataBase` in `src/app/[locale]/layout.tsx`, and the fallback in `sitemap.ts`.

## Still to come

- A web dashboard (Keystatic) for editing these files: phase 2 of `docs/superpowers/specs/2026-12-21-content-dashboard-and-automation-design.md`.
- Automatic GitHub signals (last update, CI status, demo reachable): phase 3.
- `npm run project:new -- <repo-url>` to turn a repository into a draft: phase 4.
