# Evidence Matrix — Phase 2: Keystatic Dashboard

**Date:** 2026-12-21 · **Branch:** `feat/content-migration` · **Plan:** `plans/2026-12-21-phase-2-keystatic-dashboard.md`

| # | Claim | How it was checked | Result |
| --- | --- | --- | --- |
| 1 | The dashboard opens every content file | Loaded all 5 project entries and the 3 singletons in the browser (dev server); no `aria-invalid` fields. `tests/content/keystatic-schema.contract.test.ts` also reads every file through `@keystatic/core/reader` | Pass |
| 2 | Dashboard view = site view | The same test normalizes each reader entry and deep-compares it with what the site loads | Pass |
| 3 | Editing a project works end to end | Changed Orbit's English tagline in the UI and saved. The diff touched only that field (plus `homeOrder` dropped, which led to finding 7). After the fix, `/projects/orbit` and `/projects` showed the edit on refresh. Reverted afterwards | Pass |
| 4 | Editing a singleton works end to end | Changed a Journey entry title in the UI and saved. The home page showed it after finding 8 was fixed. Reverted afterwards | Pass |
| 5 | A dashboard-created draft is safe | Created a project with only slug, order, date and English title. The site kept returning 200, and the draft was 404 and absent from `/projects`, `/` and `sitemap.xml`. Kept as `tests/fixtures/keystatic-saved-draft.json`; a test proves it loads and that publishing it unfinished fails with `title.ar must not be empty` | Pass |
| 6 | No local-mode dashboard on production deploys | `next build` + `next start` without the Keystatic env: `/keystatic`, `/keystatic/collection/projects` and `/api/keystatic/tree` returned 404; site pages returned 200; `robots.txt` disallows `/keystatic` | Pass |
| 7 | Finding: Keystatic omits empty integers | A real save dropped `"homeOrder": null`, and validation then (correctly) blocked the page. Fix: normalize missing `homeOrder` to `null`. Regression test added | Fixed |
| 8 | Finding: Keystatic omits empty strings in en/ar pairs | A real save wrote `"role": {}` and `"disclaimer": {}`. Fix: field-aware normalization that fills missing sides and drops empty optional pairs. Regression test added | Fixed |
| 9 | Full suite | `npm test` with a dev server running | 105 of 105 pass |
| 10 | Types, lint, build | `tsc --noEmit`, `npm run lint`, `next build` | Clean; 10 case-study pages still prerendered |

## Not covered

- GitHub mode (production saving) needs the owner to create the GitHub App; the steps are in `docs/content-guide.md`.
- The Arabic inputs are not right-to-left in the dashboard. Keystatic's text field has no `dir` option; the saved text is correct either way.
