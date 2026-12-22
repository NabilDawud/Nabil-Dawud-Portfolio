# Content Dashboard & Project Automation — Design

**Date:** 2026-12-21
**Status:** Approved 2026-12-21. Phase 0 spike passed (see section 9)
**Chosen approach:** Hybrid. Git-based CMS (Keystatic) for content, GitHub data synced in automatically, CV requests approved from email. No database.

## 1. Problem

Content is hard-coded in TypeScript. Adding one project means editing six or more files (`projects.ts`, `sitemap.ts`, `SelectedWorkSection.tsx`, `projects-helpers.ts`, `ProjectCard.tsx`, `skills.ts`, three contract tests and two browser QA scripts that expect exactly 5 projects). Nothing updates by itself: GitHub activity, CI status and demo availability are all static text. Each CV request arrives as an email that has to be answered by hand.

## 2. Goals

1. Add and edit projects, skills, journey and certifications, in both languages, from a dashboard, without touching code.
2. Adding a project means writing one content file. No hard-coded IDs anywhere.
3. Each project shows live, verifiable signals: last activity, CI status, whether the demo is reachable.
4. A new GitHub repository can become a draft project in one command.
5. A CV request is approved with one click, and the CV goes out automatically.
6. Keep what holds today: the site is static, has no database, costs nothing to run, every claim is verified, and EN/AR stay in step.

## 3. Non-goals

- Visit analytics, a contact-message inbox, multiple editors or roles.
- Changing the design, layout or copy of existing pages. The site should look the same after the migration. Style changes and dashboard-editable images are proposed separately in `2026-12-22-style-refinement.md`.
- Moving personal brand text (`personal.ts`) or UI dictionaries into the CMS. They change rarely, so they stay in code.

## 4. Architecture

```text
             ┌───────────────────── Keystatic dashboard (/keystatic) ─────────────────────┐
  dev:  local mode, writes files directly          prod: GitHub mode, saves as a commit on main
             └───────────────────────────────┬───────────────────────────────────────────┘
                                             ▼
   content/projects/<slug>.json   content/skills.json   content/journey.json   content/certifications.json
                                             │
                                  src/lib/content/ (loader + validator, server side)
                                             │  build fails on invalid content; the previous deploy stays live
          ┌──────────────────────────────────┼─────────────────────────────────┐
          ▼                                  ▼                                 ▼
  server pages pass projects       src/data/*.ts facades re-export      src/lib/github/ (repo stats,
  as props to client components    the JSON singletons (client-safe)    CI status, demo check; ISR daily)
```

### 4.1 Content storage

| Content | Keystatic kind | File(s) | Read by |
| --- | --- | --- | --- |
| Projects | collection | `content/projects/<slug>.json` | Server only (`fs`), passed down as props |
| Skills and AI workflow tools | singleton | `content/skills.json` | Static JSON import, so client components keep working |
| Journey | singleton | `content/journey.json` | Static JSON import |
| Certifications | singleton | `content/certifications.json` | Static JSON import |

Why projects are read on the server: a collection is a folder of files. Bundlers can't glob a folder, and a generated index would go stale while the dashboard is open in dev. Only two client components read the project list today (`SelectedWorkSection` and `ProjectsDirectoryContent`), and their parent pages are server components, so passing the list as a prop is a small change. Singletons are single files, so the existing `src/data/journey.ts` and friends become thin re-exports, and every client import keeps working unchanged.

The JSON keeps the current TypeScript shapes (`Localized<string[]>` stays `{ en: string[], ar: string[] }`), so components don't change.

### 4.2 Project schema changes (removing the hard-coded IDs)

New fields on `Project`:

| Field | Type | Replaces |
| --- | --- | --- |
| `published` | `boolean` | (new) Drafts never render, aren't in the sitemap, and get no static params |
| `order` | `number` | Array order in `projects.ts` (directory order and prev/next links) |
| `homeOrder` | `number \| null` | The 3 IDs hard-coded in `SelectedWorkSection`. Projects with a value appear on the home page, sorted by it |
| `team` | `boolean` | The `masar` / `orbit` checks in `isTeamProject` and `ProjectCard` |
| `updatedAt` | ISO date | The `projectReleaseDates` map in `sitemap.ts` |
| `diagram` | `"mishwar" \| null` | `project.id === "meshwar"` in `CaseStudyView` (looks the component up in a registry) |

The home bento layout becomes position-based instead of ID-based: the first slot is 8 columns wide, the second 4, the third full width. That gives exactly the current look for the current 3 projects.

### 4.3 Validation

`src/lib/content/validate.ts` is a hand-written validator with no new dependency, sharing its types with `src/data/types.ts`. It runs when content loads, so `next build`, `npm test` and dev all see the same errors.

- **Published projects:** every `Localized` field must be non-empty in both `en` and `ar`, the slug must match `/^[a-z0-9-]+$/`, `id` must equal `slug`, `status` and `category` must be known values, URLs must be `https`, there must be no `git@` remotes, and there must be no email addresses (the existing privacy rule).
- **Drafts:** only the structure is checked, so a half-written draft can be saved.
- **Every content file:** IDs are unique and `verifiedInProjects` references existing project IDs.

The existing truth constraints in `tests/projects/data-integrity.contract.test.ts` still run against the loaded content.

### 4.4 Keystatic dashboard

- Packages: `@keystatic/core` and `@keystatic/next`. 5.0.5 declares `next >=14` and `react ^19`, but it is not proven on Next 16.4 with Turbopack, so section 6 starts with a spike.
- Routes: `src/app/keystatic/[[...params]]/page.tsx` (outside `[locale]`) and `src/app/api/keystatic/[...params]/route.ts`.
- `src/proxy.ts`: add `keystatic` to the matcher's exclusion list, or the dashboard gets rewritten to `/en/keystatic`.
- The dashboard is set to `noindex`, and `robots.ts` disallows `/keystatic`.
- **Storage:** `local` in development. `github` in production (repo `NabilDawud/Nabil-Dawud-Portfolio`, branch `main`). Only GitHub users with write access to the repo can save. Every save is a commit, and Vercel redeploys.
- New environment variables for production: `KEYSTATIC_GITHUB_CLIENT_ID`, `KEYSTATIC_GITHUB_CLIENT_SECRET`, `KEYSTATIC_SECRET`, `NEXT_PUBLIC_KEYSTATIC_GITHUB_APP_SLUG`. A one-time GitHub App setup creates them; Keystatic walks you through it the first time you open `/keystatic` in production mode.
- Bilingual editing: each `Localized` field is an `object` with `en` and `ar` sub-fields, side by side, with the Arabic input set to `dir="rtl"` where Keystatic allows it.

### 4.5 GitHub and live signals

`src/lib/github/` holds server-only functions, called from the case-study page and the server pages that pass projects down:

| Signal | Source | Shown as |
| --- | --- | --- |
| Last activity | `GET /repos/{o}/{r}` → `pushed_at` | "Updated 3 days ago" / "آخر تحديث منذ 3 أيام" |
| Languages | `GET /repos/{o}/{r}/languages` | A small bar of language percentages on the case study |
| CI status | `GET /repos/{o}/{r}/actions/runs?branch=main&per_page=1` | A "CI passing" badge, shown only when the latest run succeeded |
| Demo reachable | `HEAD links.liveDemo` (5 s timeout) | A "Live" dot with "checked <date>"; hidden on failure |

- Refresh: the project pages and the home page set `export const revalidate = 86400` (ISR without Cache Components, per `node_modules/next/dist/docs/01-app/02-guides/incremental-static-regeneration.md`).
- `GITHUB_TOKEN` is optional (a read-only, fine-grained token). Without it, the unauthenticated limit of 60 requests per hour is enough for daily refreshes of 3 public repos.
- **It never breaks a page.** Any error, timeout or rate limit returns `null` and the signal is simply not shown. Signals only make the page better; the build never depends on them.
- Honesty rule: show only facts read from the API (dates, a pass or fail result, reachability). No invented numbers, and no star counts unless they're worth showing (off by default).
- Projects without a public repo (Masar, Orbit) show only the demo check, or nothing.

### 4.6 Project import (repo → draft)

`npm run project:new -- <github-repo-url>` (`scripts/project-new.ts`, run with `tsx`):

1. Reads repo metadata, languages, topics, homepage and README from the GitHub API.
2. Writes `content/projects/<slug>.json` with `published: false` and `status: "pending-verification"`. It fills in the title, the English tagline (from the description), `techStack` (from languages and topics), `links.github`, `links.liveDemo` (from the homepage) and `updatedAt`. Arabic fields stay empty, and the remaining narrative fields get `TODO` text.
3. Refuses to overwrite an existing slug, to import a repository that is already in the portfolio under another slug, and to import a private repository.
4. The validator rejects published projects that still contain `TODO:` text.

A project-level Claude skill, `.claude/skills/add-project/SKILL.md`, wraps it: run the script, read the README and code, draft the case study and the Arabic translation following `docs/content-guide.md`, and leave `published: false` so you review it in the dashboard before it goes live. Facts it can't verify become `disclaimers` or are left out.

### 4.7 CV requests: approve from email

The repo is public, so the CV PDF can't live in it.

1. A visitor submits the existing CV request form. No change to the UI.
2. `/api/cv-request` emails you as it does now, plus a **"Review and approve"** link: `/api/cv-request/approve?token=<t>`. The token is an HMAC-SHA256 signature (`CV_APPROVAL_SECRET`) over `{ requestId, name, email, organization, exp }`, valid for 14 days.
3. `GET` on that link returns a small confirmation page showing the request and an **Approve and send** button. A `GET` never sends anything, because email security scanners open links automatically.
4. `POST` (the button) verifies the signature and expiry, then marks the token used with `SET cv:approved:<requestId> NX EX 1209600` in the Upstash Redis instance the site already has, so it can only be approved once. It then fetches the PDF from `CV_PDF_URL` (a private, server-only URL, such as a Vercel Blob object with an unguessable path) and sends it to the requester through Resend as an attachment.
5. Invalid, expired and used links all get the same answer. Success and sending failures are stated plainly, because only the owner reaches them (changed 2026-12-22: "Request processed" would have looked like success for an expired link).
6. There's no reject button. Ignoring the email is the rejection.

New environment variables: `CV_APPROVAL_SECRET` and `CV_PDF_URL`. `cvConfig.isAvailable` keeps its current meaning: it controls the direct-download UI, which stays off.

## 5. Testing

All tests are `node:test` contract tests under `tests/`, written before the code (TDD):

- `tests/content/migration.contract.test.ts`: the loaded content deep-equals a snapshot of today's `projects.ts`, `skills.ts`, `journey.ts` and `certifications.ts`, ignoring the new fields. This proves the migration changed nothing visible.
- `tests/content/validate.contract.test.ts`: bad slugs, a missing Arabic field, `git@` links, emails and unknown statuses all fail. Drafts are allowed to be partial.
- `tests/content/selection.contract.test.ts`: `homeOrder` selection and sorting, drafts left out everywhere (directory, sitemap, static params, prev/next links), and `team` used in place of the hard-coded IDs.
- `tests/github/signals.contract.test.ts`: uses an injected `fetch` to check the success path, that 403/404/timeouts return `null`, and that CI only shows on a successful run.
- `tests/cv/cv-approval.contract.test.ts`: token signing and verification, expiry, tampering, single use (with a fake Redis), `GET` never sends, `POST` sends with the attachment.
- `tests/scripts/project-new.contract.test.ts`: maps a fake GitHub response to a draft, and refuses to overwrite.
- The existing tests that assert exactly 5 projects change to assert that the 5 audited slugs are present and published.
- Browser tests: `CHROME_PATH` comes from an env var, with a fallback to the local Playwright Chromium, so they run on Linux.

## 6. Delivery phases

| # | Phase | Output | Gate |
| --- | --- | --- | --- |
| 0 | Keystatic spike | Throwaway branch: Keystatic loads at `/keystatic` on Next 16.4 + Turbopack, past `proxy.ts`, and saves a file in local mode | Go or no-go. If no-go, fall back to the same content files with only the CLI and Claude skill (no web UI) and revisit TinaCMS |
| 1 | Content migration | `content/`, the loader and validator, the new schema fields, props refactor, no hard-coded IDs, snapshot test | Site looks identical; all tests green |
| 2 | Dashboard | Keystatic config for the 4 content types, routes, proxy exclusion, noindex | Edit a project in dev → file changes → page updates |
| 3 | Live signals | `src/lib/github/`, badges in EN and AR, ISR | Signals appear and fail silently |
| 4 | Project import | `project:new` script and the `add-project` skill | A repo becomes a valid draft |
| 5 | CV approval | Signed links, confirmation page, single use, attachment | Full flow works against Resend in dev |
| 6 | Cleanup and docs | Configurable Chrome path, README, content guide and `.env.example` updated, production setup steps for the GitHub App, Blob and secrets | `npm test`, lint and tsc pass |

Each phase is its own branch and commit series, merged when its gate passes.

## 7. Risks

| Risk | Mitigation |
| --- | --- |
| Keystatic breaks on Next 16.4 or Turbopack | Phase 0 spike before any migration work; fallback defined |
| `fs` reads of `content/` missing at runtime on Vercel (ISR re-render) | Add `outputFileTracingIncludes` for `content/**`; check on a preview deploy |
| A CMS save with bad content breaks the deploy | The validator fails the build, so Vercel keeps the last good deploy live. Keystatic field constraints catch most errors before saving |
| GitHub rate limits or outages | Signals return `null`; optional token; daily ISR |
| Email scanners triggering CV approval | `GET` only shows the page; sending needs a `POST` |
| A public repo exposing drafts | Drafts are committed but never rendered. Don't put anything confidential in a draft |

## 8. Decisions for the owner

1. Approve the Keystatic GitHub App setup on the repo, needed for production editing in phase 2.
2. Choose where the CV PDF lives for `CV_PDF_URL` (Vercel Blob recommended).
3. Optionally create a `GITHUB_TOKEN` for higher API limits.

## 9. Phase 0 spike result (2026-12-21): GO

Tried on a throwaway branch (`spike/keystatic`) with `@keystatic/core@0.6.10` and `@keystatic/next@5.0.5` on Next 16.4.5 with Turbopack:

| Check | Result |
| --- | --- |
| `npm install` (peer dependencies) | Clean. No conflicts with React 19.3 |
| `/keystatic` and `/keystatic/collection/projects` in dev | 200, and the UI renders (sidebar, collection, singleton) |
| `proxy.ts` | Works once `keystatic` is added to the matcher exclusion. Existing pages (`/`, `/ar/projects/meshwar`) still return 200 |
| Local-mode save | Creating an entry in the UI wrote `content/projects/<slug>.json` with nested `{ en, ar }` objects as expected |
| Bilingual fields | `fields.object({ en, ar }, { layout: [6, 6] })` shows English and Arabic side by side |
| `next build` | Passes. `/keystatic/[[...params]]` and `/api/keystatic/[...params]` are dynamic routes, and every existing page is still prerendered |
| `tsc --noEmit`, ESLint | Pass |
| Separate root layout for `/keystatic` | Works next to `app/[locale]/layout.tsx` (multiple root layouts; switching between them does a full page load, which is fine for an admin page) |

Notes for phase 2:

- Keystatic writes the slug field into the JSON as well as using it for the filename, so the loader has to check that `slug` matches the filename.
- The Arabic text input has no RTL direction by default. Check whether Keystatic exposes a way to set `dir`; otherwise accept LTR input boxes (the stored text is correct either way).
- Production GitHub mode wasn't tested; that needs the GitHub App (owner decision 1).
