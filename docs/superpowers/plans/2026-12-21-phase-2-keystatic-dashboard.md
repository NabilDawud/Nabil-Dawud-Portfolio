# Phase 2: Keystatic Dashboard — Implementation Plan

**Spec:** `docs/superpowers/specs/2026-12-21-content-dashboard-and-automation-design.md` (section 4.4, spike notes in section 9)
**Goal:** Edit projects, skills, journey and certifications in a web dashboard at `/keystatic`. In development it writes files directly; in production it commits to GitHub. The site keeps rendering exactly the same.
**Branch:** `feat/content-migration` (continues phase 1)

## Gaps between dashboard output and the loader

Keystatic writes every field in its schema, so what it saves can differ from today's files:

| Keystatic writes | Today's files / types | Fix |
| --- | --- | --- |
| `null` for an empty URL or integer | The key is absent (`links.github`, `hours`) | Normalize: drop `null` optional values |
| `{ en: "", ar: "" }` for an empty optional text pair | Absent (`role`, `disclaimer`, `trainingCenter`, `grade`) | Normalize: drop an optional pair when both sides are empty |
| `{ en: [], ar: [] }` for empty optional lists | Absent (`disclaimers`) | Normalize: drop it when both lists are empty |
| Doesn't store `id` (it isn't in the schema) | `id` must equal `slug` | Normalize: `id = slug`, and remove `id` from the files |
| A select value can't be `null` | `diagram: null` | Store `"none"` in the file; normalize `"none"` to `null` |

Normalization (`src/lib/content/normalize.ts`) runs before validation, in the loader and the singleton facades. That way old files and dashboard-saved files load to the same objects, and the phase 1 migration test keeps proving it.

## Tasks

1. **Install** `@keystatic/core` and `@keystatic/next`.
2. **Normalize (TDD):** `tests/content/normalize.contract.test.ts`. A Keystatic-shaped project, journey entry and certificate normalize to the current shapes, and normalizing current files changes nothing.
3. **Files:** remove `id` from `content/projects/*.json` and set `diagram: "none"` where it's `null`. Update the validator and the loader to run normalization first. The migration test must stay green without changes.
4. **Schema:** in `keystatic.config.ts`, add the `projects` collection (every `Project` field, with Localized fields as side-by-side `en`/`ar`) and the `skills`, `journey` and `certifications` singletons. Storage is `github` when `NEXT_PUBLIC_KEYSTATIC_GITHUB_APP_SLUG` is set, otherwise `local`.
5. **Round-trip test:** `tests/content/keystatic-schema.contract.test.ts` reads every content file through Keystatic's own reader (`@keystatic/core/reader`) and checks the schema covers every project field. This proves the dashboard can open what the site renders.
6. **Routes:** `src/app/keystatic/` (its own root layout, `noindex`) and `src/app/api/keystatic/[...params]/route.ts`. Exclude `keystatic` in the `proxy.ts` matcher and disallow `/keystatic` in `robots.ts`. **Production guard:** without GitHub storage configured, both the page and the API return 404, so local mode is never exposed on a deploy.
7. **Browser check:** open every entry with no errors; edit a project in the dashboard; confirm the file diff contains only the edit and the page shows it on refresh; then restore the file.
8. **Docs:** add a dashboard section to the content guide, the GitHub App setup steps, `.env.example` and the README.
