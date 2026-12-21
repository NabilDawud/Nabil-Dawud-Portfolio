# Evidence Matrix — Phase 1: Content Migration

**Date:** 2026-12-21 · **Branch:** `feat/content-migration` · **Plan:** `plans/2026-12-21-phase-1-content-migration.md`

| # | Claim | How it was checked | Result |
| --- | --- | --- | --- |
| 1 | Content survived the migration unchanged | `tests/content/migration.contract.test.ts` deep-compares the loaded content against `tests/fixtures/legacy-content.json`, captured from the TypeScript modules before migration | Pass (4 tests) |
| 2 | Pages render identically | Puppeteer with reduced motion: compared `main` innerText, `<main>` markup (React ids and inline motion styles stripped) and page height between the baseline (main code, port 3300) and the branch (port 3200), for `/`, `/projects`, `/projects?category=flagship`, `/projects/meshwar`, `/projects/masar`, `/about`, `/ar`, `/ar/projects`, `/ar/projects/orbit` and `/ar/projects/meshwar`, at 1440 px and 390 px | 20 of 20 identical |
| 3 | Invalid content is rejected with file and field | `tests/content/validate.contract.test.ts` | Pass (6 tests) |
| 4 | Drafts stay hidden | Unit: `tests/content/selection.contract.test.ts`. Live: added `content/projects/zz-draft.json` (`published: false`, `homeOrder: 1`). `/projects/zz-draft` and `/ar/projects/zz-draft` returned 404; it was absent from `/projects`, `/` and `sitemap.xml`; the home order stayed meshwar, masar, apartment-marketplace. File removed afterwards | Pass |
| 5 | No hard-coded project IDs in `src/` | `grep -rn '"meshwar"\|"masar"\|"orbit"\|"apartment-marketplace"' src` | No matches |
| 6 | Full suite, including the browser tests | `TEST_BASE_URL=http://localhost:3200 npm test` | 91 of 91 pass (previously 71 of 74; the 3 browser tests couldn't find Chrome on Linux) |
| 7 | Types and lint | `npx tsc --noEmit`, `npm run lint` | Clean |
| 8 | Production build | `npx next build` | Pass; 10 case-study pages prerendered |
| 9 | Content ships with server output (needed for ISR on Vercel) | `.next/server/app/[locale]/projects/[slug]/page.js.nft.json` lists all 8 `content/` files | Pass |
| 10 | Privacy rule covers the new files | `tests/milestone-8/e2e-routes.contract.test.ts` now scans `content/**/*.json` for emails and `mailto:` | Pass |

## Not covered

- A Vercel preview deploy wasn't run, so ISR re-rendering on Vercel is covered only by the trace check in row 9.
- The manual QA scripts `tests/browser-qa-projects.mjs` and `tests/browser-qa-milestone-8.mjs` still assert 5 project cards. That's correct for today's content; update them when a sixth project is published.
