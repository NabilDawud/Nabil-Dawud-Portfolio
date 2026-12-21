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

## Fixed after phase 3: case studies and the directory now render on the server

**Problem (pre-existing):** `CaseStudyView` and `ProjectsDirectoryContent` called `useSearchParams()` inside the page's `<Suspense>`, so in the static build everything inside rendered only in the browser. Case-study text, project cards and signals were missing from the server HTML (link previews and non-JS crawlers saw empty pages).

**Fix:** the views are pure (`CaseStudyView` takes `fromParam`, `ProjectsDirectoryView` takes `activeCategory`). Thin wrappers (`CaseStudyFromUrl`, `ProjectsDirectoryContent`) read the URL. The pages pass the pure view with defaults (`fromParam={null}`, `activeCategory="all"`) as the Suspense fallback, so the server HTML has the full content and the browser swaps in the URL-aware version.

| Check | Result |
| --- | --- |
| `tests/projects/server-rendering.contract.test.ts`: views don't call `useSearchParams`; pages use them as fallbacks; `renderToString` of the views contains the EN and AR overview/problem and every directory card | 3 of 3 (failed before the fix) |
| Built HTML (scripts stripped): `/en/projects/meshwar` contains the overview, problem, "CI passing" and the language bar; `/ar/projects/meshwar` the Arabic overview and signals; `/en/projects` and `/ar/projects` every project title | All present |
| Production interaction script (`next start`): Flagship filter click updates the URL and shows 2 cards; cards link with `?from=flagship`; a direct `?category=academic` load shows 1 card; back links honor `?from=` in EN and AR and fall back to `/projects`; no console errors or warnings on any page | 15 of 15 |
| Full suite with a dev server | 116 of 116 |

## Still open

- University Issues reports 53% CSS on GitHub, probably vendored stylesheets. That's a repository fix (`linguist-vendored`), not a site fix.
- `ProjectsDirectorySkeleton` is no longer used by any page (still exported and tested). It can be deleted later.
