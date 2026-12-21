# Evidence Matrix — Phase 3: Live Project Signals

**Date:** 2026-12-21 · **Branch:** `feat/content-migration` · **Spec:** section 4.5

| # | Claim | How it was checked | Result |
| --- | --- | --- | --- |
| 1 | Signals come from the APIs correctly | `tests/github/signals.contract.test.ts` with an injected fetch: URL parsing, language shares (top 4 + Other), CI on the default branch's completed runs, token header only when set, daily cache options | 8 of 8 pass |
| 2 | Failures never break a page | Same tests: 404, 403 (rate limit), network error and timeout all return `null`; a failing Actions endpoint drops only the CI signal; demos fall back from HEAD to GET | Pass |
| 3 | Real data | Ran the library against GitHub and the demo URLs. Meshwar: CI passing, last push 2 Nov 2026, demo up, languages. Masar: demo only (no public repo). Orbit: nothing (no links) | As expected |
| 4 | UI in both languages | Dev server: chips and language bar on `/projects/meshwar` and `/ar/projects/meshwar`; demo-only on Masar; nothing on Orbit; compact line on directory cards. Screenshots of the EN desktop header, the language bar and the AR mobile card checked by eye | Pass |
| 5 | Pages stay static with daily refresh | First build turned `/[locale]/projects` and demo pages dynamic because the demo check used `cache: "no-store"`. Fixed (demo check uses the daily data cache) with a regression assertion. Rebuild: all project pages prerendered (●); `prerender-manifest.json` shows `initialRevalidateSeconds: 86400` for project pages and `false` for home | Fixed |
| 6 | Build captures live data | The prerendered `/en/projects/meshwar` payload contains `pushedAt: 2026-11-02T19:44:03Z`; 12 fetch-cache entries written | Pass |
| 7 | Production render | `next start`: `/ar/projects/meshwar` shows the Arabic signals and language bar; 0 console errors or warnings (no hydration mismatch; dates are formatted without Intl) | Pass |
| 8 | Full suite, lint, types | `npm test` (dev server running), `npm run lint`, `tsc` | 113 of 113, clean |

## Found, not fixed (pre-existing)

- **Case-study content is not in the server HTML.** `CaseStudyView` calls `useSearchParams()` inside the page's `<Suspense>`, so the whole case study (overview, problem, solution, and now the signals) renders only in the browser. The text is in the page payload and Google renders JavaScript, but crawlers that don't run JS and link previews see an empty case study. Fix: read `from` in a small client component around the back link only, so the rest renders on the server.
- University Issues reports 53% CSS on GitHub, probably vendored stylesheets. That's a repository fix (`linguist-vendored`), not a site fix.
