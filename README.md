# Nabil Dawud — Portfolio

Bilingual (English / Arabic, LTR / RTL) personal portfolio and technical showcase for Nabil Dawud, Software Engineer (Backend / Full Stack), Gaza, Palestine.

Live: <https://nabil-dawud.vercel.app>

## Stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 16 (App Router, `src/proxy.ts` instead of `middleware.ts`) |
| UI | React 19, Tailwind CSS v4 (via `@tailwindcss/turbopack`), `lucide-react` |
| Content | Validated JSON in `content/`, edited in a Keystatic dashboard at `/keystatic` (no database) |
| i18n | Custom: `[locale]` route segment + `LanguageProvider` context + dictionaries |
| Email | Resend (contact form and CV requests) |
| Rate limiting | Upstash Redis sliding window (fails closed in production) |
| Tests | `node:test` contract tests run with `tsx`; Puppeteer browser checks |
| Hosting | Vercel |

> Next.js 16 has breaking changes from earlier versions. Read the matching guide in `node_modules/next/dist/docs/` before writing framework code (see `AGENTS.md`).

## Getting started

Requires Node.js 20+ (developed on Node 24).

```bash
npm install
cp .env.example .env.local   # fill in values, see below
npm run dev                  # http://localhost:3000
```

The site renders without any environment variables. Only the two email routes (`/api/contact`, `/api/cv-request`) need them.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server |
| `npm run build` / `npm start` | Production build / serve |
| `npm run lint` | ESLint (`eslint-config-next`) |
| `npm run project:new -- <repo-url>` | Create a draft project from a public GitHub repository |
| `npm run film -- <slug> <folder>` | Put a finished video on a project's page and card (see the content guide) |
| `npm test` | All `tests/**/*.contract.test.ts` |
| `npx tsc --noEmit` | Type check |

GitHub Actions runs lint, types, the build and all the tests on every pull request and on `main` (`.github/workflows/tests.yml`).

The contract tests that mention `TEST_BASE_URL` launch a real browser. They need a running site (`TEST_BASE_URL`, default `http://localhost:3000`). Chrome is found through `CHROME_PATH`, else the newest Playwright Chromium in `~/.cache/ms-playwright`, else a system install (`tests/support/browser-env.mjs`). `tests/site/` opens every page of the sitemap in both languages and four screen sizes, and goes through the filter, the certificate viewer and the contact form.

## Environment variables

All are server-side only. See `.env.example` for the full comments.

| Variable | Purpose |
| --- | --- |
| `RESEND_API_KEY` | Resend API key (secret) |
| `RESEND_FROM_EMAIL` | Sender on a domain verified in Resend |
| `CONTACT_RECEIVING_EMAIL` | Inbox that receives contact messages and CV requests |
| `CV_APPROVAL_SECRET`, `CV_PDF_URL` | Optional. Add an approval button to CV request emails (see the content guide) |
| `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` | Distributed rate limiter. Both forms refuse requests without it |
| `CRON_SECRET` | Protects `/api/keep-alive`, the daily task that stops Upstash deleting an idle free database |
| `TRUSTED_PROXY_STRATEGY` | `vercel` \| `cloudflare` \| `standard`. Required in production; the API routes refuse requests if it is unset |
| `NEXT_PUBLIC_SITE_URL` | Optional, overrides the base URL in `sitemap.xml` |
| `GITHUB_TOKEN` | Optional, read-only token for live project signals (higher GitHub API limit) |
| `KEYSTATIC_GITHUB_CLIENT_ID`, `KEYSTATIC_GITHUB_CLIENT_SECRET`, `KEYSTATIC_SECRET`, `NEXT_PUBLIC_KEYSTATIC_GITHUB_APP_SLUG` | Production dashboard (GitHub mode). Without them `/keystatic` returns 404 in production |

## Project structure

```text
content/                 # Site content as JSON: projects/<slug>.json, skills, journey, certifications
keystatic.config.ts      # Dashboard schema for content/
public/films/            # Videos of the projects, made by npm run film
src/
  app/
    [locale]/            # en and ar pages: home, about, contact, projects, projects/[slug]
    keystatic/           # Content dashboard (own root layout, noindex, 404 in production without GitHub mode)
    api/keystatic/       # Dashboard API
    api/contact/         # Contact form -> Resend (honeypot, size guard, rate limit)
    api/cv-request/      # CV request -> email to the owner; approve/ sends the CV after they confirm
    global-not-found.tsx # The 404 page of every wrong address, in the visitor's language
    fonts.css            # The site's own fonts (files in assets/fonts/)
    robots.ts, sitemap.ts
  proxy.ts               # Locale routing: "/" is English (rewritten to /en), "/ar/*" is Arabic, "/en/*" redirects to clean URLs
  data/                  # Types, facades over content/, plus personal.ts and education.ts
  lib/pictures/          # Pictures made at build time: gold versions, portrait in words, shared links; the pictures' version
  lib/content/           # Content loader (server only), normalizer, validator, dashboard guard
  i18n/                  # Locale config, LanguageProvider, UI dictionaries (en.ts / ar.ts)
  components/
    home/ about/ contact/ projects/ cv/   # Page sections
    light/               # The light: hero stage, beam, floor light, dust (styles in app/light.css)
    projects/art/        # Drawings of the project tiles, picked by the content field `diagram`
    projects/demos/      # Demos on the project pages (selling the last bag, booking a seat with the internet off)
    films/               # Videos: the silent loop on a card, the window, the player
    layout/              # SiteDocument (the HTML around every page), Navbar, MobileNav, Footer, LanguageSwitcher, PageHeader
    ui/                  # Button, Badge, Container, SectionHeading, TextLink
    seo/                 # JSON-LD structured data
  lib/                   # seo, fonts, navigation, validators, rate limiter, client IP extraction, security headers
  lib/github/            # Live project signals: last commit, CI, languages, demo check (daily ISR)
scripts/                 # project:new (GitHub repository to draft project), film (finished video to web files)
tests/                   # Contract tests grouped by area; site/ goes through the pages in a browser
docs/                    # Handoff report, content guide, superpowers plans/specs
```

## Routing and i18n

- English uses clean URLs (`/`, `/projects/meshwar`). `src/proxy.ts` rewrites them internally to `/en/...` so they match `app/[locale]/`.
- Arabic lives under `/ar/...` and renders right to left.
- A wrong address gets `src/app/global-not-found.tsx`: finished HTML with status 404. `src/proxy.ts` tells it the language in the `x-locale` header.
- Each language preloads only its own fonts (`src/lib/fonts.ts`). The other language's fonts come once the page has loaded. The language switch is a real link, so it also works before the scripts arrive.
- Any `/en/...` URL gets a 308 redirect to its clean form, so no page has two English URLs.
- Content strings are `Localized<T>` objects (`{ en, ar }`) in `src/data/`. Interface strings live in `src/i18n/dictionaries/`. In client components, `useLanguage()` returns `t` (dictionary) and `l()` (picks the active language from a `Localized` value).

## Content

Projects, skills, journey and certifications are JSON files in `content/`. Edit them in the dashboard at <http://localhost:3000/keystatic> while `npm run dev` is running, or by hand. Adding a project means adding one file, `content/projects/<slug>.json`. See [docs/content-guide.md](docs/content-guide.md), which also covers turning on the dashboard in production.

Content rules the tests enforce:

- Every claim has to be verifiable. Projects carry a `status` (`verified-production`, `verified-demo`, `verified-code`, `pending-verification`, `provisional`) and optional `disclaimers`.
- English and Arabic must stay in step: every `Localized` field needs both languages.
- No plaintext email addresses or `mailto:` links anywhere in client code or data.

## Deployment

Vercel is the target. Set every variable above in the project settings, with `TRUSTED_PROXY_STRATEGY=vercel`, and deploy `main`. [docs/milestone-8-handoff-report.md](docs/milestone-8-handoff-report.md) has the Resend domain and Upstash setup steps.

## Documentation

| Doc | Contents |
| --- | --- |
| [docs/content-guide.md](docs/content-guide.md) | How to add or edit projects, videos and other content |
| [docs/milestone-8-handoff-report.md](docs/milestone-8-handoff-report.md) | v1.0 release report: architecture, security model, launch checklist, known limits |
| [docs/superpowers/](docs/superpowers/) | Plans, specs and evidence matrices for each milestone (history of how the site was built) |
| `CLAUDE.md` / `AGENTS.md` | Instructions for coding agents |
