# Content guide

Site content lives in JSON files under `content/`. They are validated every time they load, so `npm run dev`, `npm test` and `next build` all report a broken file by name and field. Nothing is fetched at runtime: change a file, commit, and the next deploy picks it up.

| File | Contents | Read through |
| --- | --- | --- |
| `content/projects/<slug>.json` | One project and its full case study per file | `src/lib/content/projects.ts` (server only) |
| `content/skills.json` | `{ groups, aiWorkflowTools }` | `src/data/skills.ts` |
| `content/journey.json` | `{ entries }`: experience, programs, education timeline | `src/data/journey.ts` |
| `content/certifications.json` | `{ items }`, each with an optional scan | `src/data/certifications.ts` |
| `content/profile.json` | The portrait and its description | `src/data/profile.ts` |
| `src/data/education.ts` | Degree and Tawjihi highlight (still TypeScript) | |
| `src/data/personal.ts` | Name, title, headline, socials, `cvConfig` (still TypeScript) | |
| `src/data/types.ts` | Schemas for all of the above | |

Validation rules are in `src/lib/content/validate.ts`. Interface text (button labels, section headings, form copy) is in `src/i18n/dictionaries/en.ts` and `ar.ts`, typed by `src/i18n/types.ts`. Both files must have the same keys.

## Editing in the dashboard

Run `npm run dev` and open <http://localhost:3000/keystatic>.

- **Work → Projects:** one entry per project. **Create** adds a new project as a draft (`Published` unchecked). Fields are laid out with English and Arabic side by side.
- **Profile → Portrait:** the photo on the home page (see "Pictures" below).
- **Profile → Skills / Journey / Certifications:** lists you can add to, reorder by dragging, and edit.
- In development, **Save** writes straight to the files in `content/`. Refresh the site to see the change, then commit the files like any other change.
- The dashboard can't enforce "both languages filled in" only for published projects. That rule is checked when content loads: if you publish a project with an empty Arabic field, the dev server and `next build` stop with a message such as `content/projects/x.json: title.ar must not be empty`. On Vercel the previous deploy stays live.
- Leaving an optional field empty (period, disclaimers, journey role, certificate hours, grade or date) hides it on the site.
- **Certificates from one place** (Claude, TAQAT, ProgrammingAdvices) share one card that visitors slide through. To add one: Certifications → open the group → **Group: certificates** → Add → name, date and scan → Add → Done → Save. If the group says how many courses the whole program has, the site counts by itself: "5 of 24 courses completed". Add new ones at the **end** of the list: the dashboard names pictures by their place, and after a reorder visitors can see an old saved picture under the wrong name for a while.

### Turning on the dashboard in production (one-time)

On a deploy, the dashboard saves by committing to GitHub. Until this is set up, `/keystatic` returns 404 in production.

1. Locally, add `NEXT_PUBLIC_KEYSTATIC_STORAGE=github` to `.env.local` and run `npm run dev`.
2. Open `/keystatic` and follow Keystatic's setup. It creates a GitHub App for `NabilDawud/Nabil-Dawud-Portfolio` and writes `KEYSTATIC_GITHUB_CLIENT_ID`, `KEYSTATIC_GITHUB_CLIENT_SECRET`, `KEYSTATIC_SECRET` and `NEXT_PUBLIC_KEYSTATIC_GITHUB_APP_SLUG` to your local env file.
3. Install the GitHub App on the repository when GitHub asks.
4. In the GitHub App settings, add the production callback URL `https://<your-domain>/api/keystatic/github/oauth/callback`.
5. Add the four `KEYSTATIC_*` values to Vercel (Project Settings → Environment Variables) and redeploy.
6. Open `https://<your-domain>/keystatic` and sign in with GitHub. Only accounts with write access to the repository can save. Each save is a commit on `main`, which triggers a new Vercel deploy.

## Rules

1. **Both languages, always.** Every `Localized` field needs `en` and `ar`. The Arabic is written for Arabic readers, not translated word by word (see "Arabic voice" below).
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

### Arabic voice

Strong, clear and easy to read. `tests/content/wording.contract.test.ts` stops the words that broke this before.

- Short sentences that start with what happens: «يخطّط الراكب رحلته من هاتفه حتى دون شبكة».
- First person for your own work: «بنيتُ», «صمّمتُ».
- Everyday words: «الكود» not «الشفرة», «كل» not «كافة», «كيف بُني المشروع» not «دراسة حالة تقنية». No heavy praise such as «رصينة» or «صارمة».
- Keep product names and common terms in Latin letters: Laravel, React, Full Stack, REST API.
- Backend comes first; React and the front end are described as an addition to it.

## Adding a project

### From a GitHub repository

```bash
npm run project:new -- https://github.com/NabilDawud/my-repo
```

This writes an unpublished `content/projects/my-repo.json`. Add `--slug other-name` to choose the URL.

- **Filled in from GitHub:** title, tagline (from the description; Arabic text goes to the Arabic field), tech stack (languages at 5% or more, plus topics it recognizes), repository link, and demo link (from the repo's website field, https only).
- **Left for you:** everything else starts with `TODO:`, and Arabic is empty. A project can't be published while any `TODO:` is left. Check `category`, `team` and `status` too, since those are defaults.
- **Refused:** private repositories (drafts are committed to a public repo), repositories already in the portfolio under any slug, and slugs already in use.

It makes three GitHub API requests. If you hit the hourly limit, set `GITHUB_TOKEN` in your shell first.

To have the case study drafted as well, ask Claude Code to "add this project: <repo-url>". The `add-project` skill (`.claude/skills/add-project/`) runs the command, reads the code, and writes both languages, leaving the project unpublished for your review.

### In the dashboard or by hand

1. Easiest: **Create** in the dashboard (`/keystatic` → Projects). By hand: copy an existing file in `content/projects/` to `content/projects/<new-slug>.json`; the filename must equal `slug`.
2. Fill in every field in both languages. While `published` is `false`, empty text is allowed, so you can save a half-written draft.
3. Set the placement fields:

   | Field | Meaning |
   | --- | --- |
   | `published` | `false` keeps it out of every page, the directory, the sitemap and the static build (the URL returns 404) |
   | `order` | Position in the directory and in prev/next navigation (ascending) |
   | `homeOrder` | Place in the home page grid, two projects in a row. `1` and `2` are the largest. Leave it out (or empty in the dashboard) to keep it off the home page. No two published projects may share a number |
   | `featured` | Kept in the data, but the current design does not show it |
   | `team` | Adds "with a team" after your role on the project's tile. Set it when you built the project within a team |
   | `updatedAt` | `YYYY-MM-DD`, used as the sitemap's `lastModified` |
   | `cover`, `phone` | A wide and a phone screenshot, both optional (see "Pictures" below). In the wide picture, `light` (`x` and `y`, percent from the left and top) is where the circle of light starts; leave it out for the middle |
   | `diagram` | `"none"` shows the project's pictures; this is right for almost every project. The others are drawn in code: `"mishwar"` (transit map, with a network switch on the project page), `"storefront"` (shop front, with an order to run; needs both pictures) and `"approvals"` (approval route with a stamp). For a new one, see "A new drawing or demo" below |

4. Add the project's ID to `verifiedInProjects` on each skill it proves in `content/skills.json` (a test checks that these references exist). Every skill is listed on the About page, the first group largest. Fill in `nameAr` only when a skill's name is a phrase; product names such as Laravel stay as they are.
5. Category: one of `flagship`, `backend-api`, `fullstack`, `academic`. A new category needs `ProjectCategory` in `types.ts`, `ALLOWED_CATEGORIES` in `src/data/projects-helpers.ts`, the validator list, and filter labels in both dictionaries.
6. Optional: add truth-constraint assertions for the project in `tests/projects/data-integrity.contract.test.ts`, as the audited projects have.
7. Check: `npm test`, `npx tsc --noEmit`, `npm run lint`. Then open `/projects/<slug>` and `/ar/projects/<slug>` in the dev server and check both directions on a phone-sized screen.

The pinned counts in `tests/projects/*` are scoped to the 5 audited projects, so a new project doesn't break them. The two manual QA scripts `tests/browser-qa-projects.mjs` and `tests/browser-qa-milestone-8.mjs` still expect 5 cards; update them when you add a project.

## Pictures

Change pictures in the dashboard. Each upload is saved with the content and appears after the next deploy.

| Picture | Where | What to upload |
| --- | --- | --- |
| Portrait | Profile → Portrait | PNG or WebP with a **transparent background**, about 1150 × 1050, face in the upper middle (center at about 49% across and 27% of the width down) |
| Project, wide | Projects → Wide picture | A real screen, about 1240 × 730 |
| Project, phone | Projects → Phone picture | A real phone screen, about 780 × 1690 |
| Certificate | Profile → Certifications | A scan or photo, landscape (7:5 fits the cards exactly). The first four in the list are on the home page, all are on the About page. **Checking page** adds a "Verify with the issuer" link; open it first and make sure it shows no private details |
| Degree, Tawjihi | Files in `public/assets/education/`, named in `src/data/education.ts` | Scans with private details covered: the birth date on the degree; the birth date, ID number, student number and codes on the Tawjihi. The degree's verification code is visible on purpose. Not in the dashboard |

- **Uploads are public.** They are saved in a public repository and stay in its history. Cover ID numbers, phone numbers and other private details before uploading, and use demo data in screenshots.
- **Limits:** PNG, JPG, WebP or AVIF, 4 MB at most. `next build` stops with the file name if a picture is missing or too large; on Vercel the previous deploy stays live.
- **Description:** one sentence in both languages for people who can't see the picture. A certificate uses its title.
- **Arabic screens:** if the app has an Arabic version, add it as "Picture for the Arabic site". Without one, the Arabic site shows the first picture.
- **Shared links:** each project page has its own picture for WhatsApp, LinkedIn and others, in both languages, made from its name and pictures (`src/lib/pictures/share.ts`). A project without pictures shows its name and the light. WhatsApp and LinkedIn keep the old picture of a link they already know for some days.
- **Replacing a picture:** the new one shows up right after the deploy. Every picture has a version in its address that changes with the files (`src/lib/pictures/version.ts`). In components, use `Picture` from `src/components/ui/Picture.tsx`, not `next/image`. On your own computer, start `npm run dev` again to see a replaced picture.
- **Made for you:** the gold version of a project picture, the portrait drawn with words, and its shadow are made during the build (`src/lib/pictures/`), so one upload is enough. The words are ready-made sheets in `src/assets/portrait/`.

## A new drawing or demo

1. Add the name to `ProjectDiagram` in `src/data/types.ts`, `PROJECT_DIAGRAMS` in `src/lib/content/validate.ts`, and the options of `diagram` in `keystatic.config.ts`.
2. Add a scene to `SCENES` in `src/components/projects/art/ProjectArt.tsx`. It is drawn twice, in the dark (`night`) and in the light (`day`). Its `.at-…` class in `src/app/light.css` says where the light starts.
3. Add the words on its tile to `projects.cues` in both dictionaries.
4. Optional: a demo for the project page, in `src/components/projects/demos/`, registered in `DEMOS` in `CaseStudyView.tsx`. A demo must follow the real rules of the project.

## Editing other content

- **Skills, journey, certifications**: edit the JSON in `content/`. IDs must be unique. The journey is told in full on the About page; the home page shows only the names. A period is shown when it has a date or a year in it. Some tests under `tests/about/` and `tests/home/` check specific entries.
- **"What I work on"** on the home page: `src/data/focus.ts`. The projects under each item are not typed in; they come from `verifiedInProjects` in `content/skills.json`.
- **CV**: requests arrive by email, and you approve them from there (see "CV requests" below). The PDF must not be in this repository, because it is public. `cvConfig.isAvailable` in `personal.ts` controls a public download button and stays `false`.
- **ND mark, tab icon and share pictures**: the mark is drawn once, in `src/app/icon.svg`. After a change to it, the portrait or the light, run the site and then `npm run brand:pictures`; it remakes `favicon.ico`, `apple-icon.png` and `public/assets/images/share-{en,ar}.jpg`. Do not edit those by hand.
- **Page not found**: the words are `missing` in both dictionaries, the drawing is `.missing` in `src/app/light.css`.
- **Site title and description** (tab, search results, shared links): `siteText` in `src/lib/seo.ts`, in both languages.
- **Site address**: the site URL is set in three places: `SITE_URL` in `src/lib/seo.ts`, `metadataBase` in `src/app/[locale]/layout.tsx`, and the fallback in `sitemap.ts`.

## How dashboard files are read

Keystatic leaves empty values out of the files (an empty text pair is saved as `{}`, an empty number is omitted, and `diagram` is `"none"` rather than `null`). `src/lib/content/normalize.ts` converts this into the site's types before `src/lib/content/validate.ts` checks it. `tests/content/keystatic-schema.contract.test.ts` reads every file through Keystatic's own reader and checks the result matches what the site renders; `tests/fixtures/keystatic-saved-draft.json` is a real dashboard save kept as a regression fixture.

## Live signals (automatic)

Project pages show facts read from public sources. They need no editing:

| Signal | Source | Shown when |
| --- | --- | --- |
| Demo online · checked <date> | The project's `links.liveDemo` answers with a success status | The demo is reachable |
| CI passing | Latest completed GitHub Actions run on the default branch | That run succeeded |
| Last commit <date> | GitHub `pushed_at` | `links.github` is a public repo |
| Repository languages | GitHub's language byte counts (top 4 + Other) | `links.github` is a public repo |

They appear on the case study (a line under the header, language bar in the tech stack section) and as a short line on the tiles of the projects page. Project pages re-render at most once a day (`revalidate = 86400`) and API responses are cached for the same period. Any failure (rate limit, timeout, repo gone) hides the signal instead of breaking the page. Code: `src/lib/github/signals.ts`, UI: `src/components/projects/ProjectSignals.tsx`. `GITHUB_TOKEN` is optional.

The language bar reports GitHub's byte counts as they are. Vendored or generated files (compiled CSS, for example) can make a backend project look frontend-heavy; fix that in the repository with a `.gitattributes` entry such as `public/css/* linguist-vendored`.

## CV requests

1. A visitor fills in the "Request CV" form, and you get an email with a **Review and approve** button.
2. The button opens a page showing who asked. Opening it sends nothing.
3. **Approve and send** emails the PDF to them, in the language they used on the site. To decline, ignore the email.

Each link sends the CV once and expires after 14 days. Clicking the button again is safe: the page shows when the CV was sent, and sends nothing. If sending fails, the page says so and the link keeps working. The requester sees `CONTACT_RECEIVING_EMAIL` as the reply address, so their replies reach you.

### Turning it on (one-time)

Until this is set up, request emails arrive without the button and you reply by hand.

1. **Store the PDF privately.** In Vercel, open Storage → `portfolio-private` (a private Blob store connected to this project) → upload the PDF, then copy its URL. The file can't be opened without the store's token, which Vercel adds to the project as `BLOB_READ_WRITE_TOKEN`. Any other direct https link to a PDF also works, but anyone with such a link can open it. Maximum 10 MB. Never commit the PDF.
2. **Create a secret:** `openssl rand -base64 48`
3. **In Vercel** (Project Settings → Environment Variables) add `CV_PDF_URL` and `CV_APPROVAL_SECRET`, then redeploy. The existing Resend and Upstash variables are also needed. If your site isn't at the address in `src/lib/seo.ts`, set `NEXT_PUBLIC_SITE_URL`.
4. **Resend must have a verified domain.** With its `onboarding@resend.dev` test sender, email only reaches your own address.
5. **Test it:** request your own CV on the site and approve it.

To update the CV, upload the new file and change `CV_PDF_URL`. Changing `CV_APPROVAL_SECRET` cancels every link already sent.
