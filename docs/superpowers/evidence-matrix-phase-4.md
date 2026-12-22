# Evidence Matrix: Phase 4, Project Import

**Date:** 2026-12-22 · **Branch:** `phase-4/project-new` · **Spec:** section 4.6

| # | Claim | How it was checked | Result |
| --- | --- | --- | --- |
| 1 | A repository becomes a valid draft | `tests/scripts/project-new.contract.test.ts` with an injected fetch; real runs on `E-Shop-EC` and `Charitize` (drafts deleted afterwards) | Pass |
| 2 | Only GitHub facts are filled in | Same tests: small languages and unknown topics left out, stock README headings ignored, http homepages and emails dropped, everything else `TODO:` | Pass |
| 3 | Nothing is overwritten or duplicated | Same tests; real run on `apartment-maintenance-marketplace` is refused because it is already in as `apartment-marketplace` | Pass |
| 4 | Private repositories are refused | Test with a token-visible private repo; real run on a private repo without a token | Pass |
| 5 | A draft stays hidden but opens in the dashboard | Dev server with the real `E-Shop-EC` draft: 404 in EN and AR, absent from `/projects` and the sitemap, dashboard entry URL returns 200; Keystatic's reader reads a draft identically in the tests | Pass |
| 6 | Unfinished drafts can't be published | Validator test for leftover `TODO:` text | Pass |
| 7 | New content doesn't break the test suite | Full suite with a sixth published project in a home slot, a real draft and an edited skill in place, then again with content restored | 120 of 120 both times; `tsc`, lint and `next build` clean |

The `add-project` skill has not been run end to end yet; its first real use will be the first test.

## Fixed along the way: tests that froze the content

Adding a project or a draft, or editing skills, failed the suite, although the content guide said it wouldn't. The old tests only passed because nothing had been added since the migration.

- `tests/content/migration.contract.test.ts` pinned all content to the pre-migration snapshot. It was a one-time proof (recorded in the phase 1 evidence), so it is removed. Its skill-reference check moved to `skill-references.contract.test.ts`.
- Fixed counts and lists in the sitemap, static route, home grid, selection, normalizer and Keystatic reader tests now follow the content. The five audited projects must still be present, and their wording limits in `data-integrity.contract.test.ts` are unchanged.
