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
| `src/data/personal.ts` | Name, title, headline, links to GitHub, LinkedIn and YouTube, `cvConfig` (still TypeScript) | |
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
   | `homeOrder` | Place in the home page grid, two projects in a row. `1` and `2` come first and have the largest names. Leave it out (or empty in the dashboard) to keep it off the home page. No two published projects may share a number |
   | `featured` | Kept in the data, but the current design does not show it |
   | `team` | Adds "with a team" after your role on the project's tile. Set it when you built the project within a team |
   | `updatedAt` | `YYYY-MM-DD`, used as the sitemap's `lastModified` |
   | `cover`, `phone` | A wide and a phone screenshot, both optional (see "Pictures" below). In the wide picture, `light` (`x` and `y`, percent from the left and top) is where the circle of light starts; leave it out for the middle |
   | `film` | The project's video, optional. It is prepared with one command, then only the two YouTube links are added in the dashboard (see "Videos" below) |
   | `diagram` | `"none"` is right for almost every project. `"mishwar"` (a seat booked with the internet off, with a map) and `"storefront"` (shop front, with an order to run; needs a phone picture) add a demo to the project page; the project still shows its own pictures. `"approvals"` (approval route with a stamp) is a drawing in place of pictures. For a new one, see "A new demo or drawing" below |

4. Add the project's ID to `verifiedInProjects` on each skill it proves in `content/skills.json` (a test checks that these references exist). Every skill is listed on the About page, the first group largest. Fill in `nameAr` only when a skill's name is a phrase; product names such as Laravel stay as they are.
5. Category: one of `flagship`, `backend-api`, `fullstack`, `academic`. A new category needs `ProjectCategory` in `types.ts`, `ALLOWED_CATEGORIES` in `src/data/projects-helpers.ts`, the validator list, and filter labels in both dictionaries.
6. Optional: add truth-constraint assertions for the project in `tests/projects/data-integrity.contract.test.ts`, as the audited projects have.
7. Check: `npm test`, `npx tsc --noEmit`, `npm run lint`. Then open `/projects/<slug>` and `/ar/projects/<slug>` in the dev server and check both directions on a phone-sized screen.

The pinned counts in `tests/projects/*` are scoped to the 5 audited projects, so a new project doesn't break them. The browser tests in `tests/site/` read the pages from the sitemap, so a new project is checked by itself.

## Pictures

Change pictures in the dashboard. Each upload is saved with the content and appears after the next deploy.

| Picture | Where | What to upload |
| --- | --- | --- |
| Portrait | Profile → Portrait | PNG or WebP with a **transparent background**, about 1150 × 1050, face in the upper middle (center at about 49% across and 27% of the width down) |
| Project, wide | Projects → Wide picture | A real screen, about 1240 × 730. A project with a video gets it from the video (see "Videos" below) |
| Project, phone | Projects → Phone picture | A real phone screen, about 780 × 1690, with demo data. A project with a video shows it only on its own page |
| Certificate | Profile → Certifications | A scan or photo, landscape (7:5 fits the cards exactly). The first four in the list are on the home page, all are on the About page. **Checking page** adds a "Verify with the issuer" link; open it first and make sure it shows no private details |
| Degree, Tawjihi | Files in `public/assets/education/`, named in `src/data/education.ts` | Scans with private details covered: the birth date on the degree; the birth date, ID number, student number and codes on the Tawjihi. The degree's verification code is visible on purpose. Not in the dashboard |

- **Uploads are public.** They are saved in a public repository and stay in its history. Cover ID numbers, phone numbers and other private details before uploading, and use demo data in screenshots.
- **Limits:** PNG, JPG, WebP or AVIF, 4 MB at most. `next build` stops with the file name if a picture is missing or too large; on Vercel the previous deploy stays live.
- **Description:** one sentence in both languages for people who can't see the picture. A certificate uses its title.
- **Arabic screens:** if the app has an Arabic version, add it as "Picture for the Arabic site". Without one, the Arabic site shows the first picture.
- **Shared links:** each project page has its own picture for WhatsApp, LinkedIn and others, in both languages, made from its name and pictures (`src/lib/pictures/share.ts`). A project with a video shows its whole wide picture with a play sign, and how long the video is. A project without pictures shows its name and the light. WhatsApp and LinkedIn keep the old picture of a link they already know for some days.
- **Replacing a picture:** the new one shows up right after the deploy. Every picture has a version in its address that changes with the files (`src/lib/pictures/version.ts`). In components, use `Picture` from `src/components/ui/Picture.tsx`, not `next/image`. On your own computer, start `npm run dev` again to see a replaced picture.
- **Made for you:** the gold version of a project picture, the portrait drawn with words, and its shadow are made during the build (`src/lib/pictures/`), so one upload is enough. The portrait is drawn with the names of all projects and their parts, from ready-made sheets in `src/assets/portrait/`. After adding or renaming a project, `npm run brand:words` draws the sheets again.

## Videos

A project can have a video in Arabic and English. Visitors watch it here or on YouTube, whichever they like. A short silent part of it plays inside the light on the home page and the projects page.

### Adding a video

1. Finish the video first, in both languages, and upload both to YouTube. The files stay in the history of this repository, 55 to 80 MB for each run of the command, so don't use it for a draft.
2. Run the command with the project's address on the site and the folder of the finished video. It takes some minutes:

   ```bash
   npm run film -- dukkanak ../portfolio-videos/projects/dukkanak
   ```

3. In the dashboard, open the project. Under **Video**, paste the two YouTube links. Under **Wide picture**, describe the new picture in both languages and choose where the light falls first. Save.
4. Look at the project's card and page in both languages. Then commit `content/projects/<slug>.json`, `public/films/<slug>/` and `public/assets/projects/<slug>/`.

The folder of the video has these files. The names start with the name of the folder:

| File | What it is |
| --- | --- |
| `dukkanak.mp4`, `dukkanak-en.mp4` | The video, in Arabic and in English |
| `dukkanak-loop.mp4`, `dukkanak-loop-en.mp4` | About 10 silent seconds that start again without a visible jump |
| `covers/cover-ar.webp`, `covers/cover-en.webp` | The wide picture, 1240 × 730. Leave out the English one if the app itself is only in Arabic |

From them the command makes eight files in `public/films/<slug>/`: for each language a full one, a small one for phones, a tiny one for slow internet (3g and slower) and for visitors who save data, and the silent one. It also puts the wide picture in its place and writes the length and the day into the project's file. If something is missing or comes out wrong, it says so and changes nothing. It uses the ffmpeg of the videos folder; `FFMPEG_PATH` names another one.

### Good to know

- **A new version of a video:** run the command again. Visitors get the new one at once.
- **Changing only a YouTube link:** dashboard → Save. A language without a link shows no "Watch on YouTube", and the video still plays here.
- **Private details:** the videos are public, like the pictures. Demo data only, and no phone numbers.
- **What visitors download:** nothing before they press play, except the silent part (under 1 MB) of the cards they look at. It stays off for visitors who save data, are on very slow internet (2g) or turned movement off, and everyone can stop it with the button on the picture.
- **A missing file stops the build** with its name, as with pictures. On Vercel the previous deploy stays live.
- **If the files ever get too large for GitHub or Vercel** (GitHub refuses a single file over 100 MB): put the folder `public/films` in a public store such as Vercel Blob, change the address in `filmUrl()` (`src/lib/films.ts`), and allow that address as `media-src` in `src/lib/security-headers.ts`.

## A new demo or drawing

1. Add the name to `ProjectDiagram` in `src/data/types.ts`, `PROJECT_DIAGRAMS` in `src/lib/content/validate.ts`, and the options of `diagram` in `keystatic.config.ts`.
2. **A demo** for the project page goes in `src/components/projects/demos/` and is registered in `DEMOS` in `CaseStudyView.tsx`. It must follow the real rules of the project: write them in a file of their own with a test, like `booking-machine.ts` and `order-machine.ts`. The words go in both dictionaries, under `projects`.
3. **A drawing** is only for a project that has no screens to show. It is a scene in `src/components/projects/art/ProjectArt.tsx`, drawn twice: in the dark (`night`) and in the light (`day`). Its `.at-…` class in `src/app/light.css` says where the light starts.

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
