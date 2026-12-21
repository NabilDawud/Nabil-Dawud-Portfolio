# Nabil Dawud — Portfolio

Bilingual (English / Arabic, LTR / RTL) personal portfolio and technical showcase for Nabil Dawud, Software Engineer (Backend / Full Stack), Gaza, Palestine.

Live: <https://nabil-dawud.vercel.app>

## Stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 16 (App Router, `src/proxy.ts` instead of `middleware.ts`) |
| UI | React 19, Tailwind CSS v4 (via `@tailwindcss/turbopack`), `motion`, `lucide-react` |
| Content | Typed TypeScript modules in `src/data/` (no CMS, no database) |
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
| `npm test` | All `tests/**/*.contract.test.ts` |
| `npx tsc --noEmit` | Type check |

Three contract tests launch a real browser: `tests/cv/cv-request-ui`, `tests/milestone-8/language-switcher-stability` and `tests/milestone-8/reduced-motion`. They need a running dev server (`TEST_BASE_URL`, default `http://localhost:3000`) and currently hard-code a Windows Chrome path, so they fail on Linux and macOS until that path is made configurable. The `tests/browser-qa*.mjs` scripts are manual QA runs with the same limitation.

## Environment variables

All are server-side only. See `.env.example` for the full comments.

| Variable | Purpose |
| --- | --- |
| `RESEND_API_KEY` | Resend API key (secret) |
| `RESEND_FROM_EMAIL` | Sender on a domain verified in Resend |
| `CONTACT_RECEIVING_EMAIL` | Inbox that receives contact messages and CV requests |
| `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` | Distributed rate limiter |
| `TRUSTED_PROXY_STRATEGY` | `vercel` \| `cloudflare` \| `standard`. Required in production; the API routes refuse requests if it is unset |
| `NEXT_PUBLIC_SITE_URL` | Optional, overrides the base URL in `sitemap.xml` |

## Project structure

```text
src/
  app/
    [locale]/            # en and ar pages: home, about, contact, projects, projects/[slug]
    api/contact/         # Contact form -> Resend (honeypot, size guard, rate limit)
    api/cv-request/      # CV request -> Resend email to the owner, who replies to the requester by hand
    robots.ts, sitemap.ts
  proxy.ts               # Locale routing: "/" is English (rewritten to /en), "/ar/*" is Arabic, "/en/*" redirects to clean URLs
  data/                  # ALL site content: projects, skills, journey, education, certifications, personal
  i18n/                  # Locale config, LanguageProvider, UI dictionaries (en.ts / ar.ts)
  components/
    home/ about/ contact/ projects/ cv/   # Page sections
    layout/              # Navbar, MobileNav, Footer, LanguageSwitcher
    ui/                  # Button, Badge, SpotlightCard, MagneticButton, CustomCursor, AmbientSpotlight
    brand/ seo/          # Monogram, social icons, JSON-LD structured data
  lib/                   # seo, navigation, validators, rate limiter, client IP extraction
tests/                   # Contract tests grouped by area, plus browser QA scripts
docs/                    # Handoff report, content guide, superpowers plans/specs
```

## Routing and i18n

- English uses clean URLs (`/`, `/projects/meshwar`). `src/proxy.ts` rewrites them internally to `/en/...` so they match `app/[locale]/`.
- Arabic lives under `/ar/...` and renders right to left.
- Any `/en/...` URL gets a 308 redirect to its clean form, so no page has two English URLs.
- Content strings are `Localized<T>` objects (`{ en, ar }`) in `src/data/`. Interface strings live in `src/i18n/dictionaries/`. In client components, `useLanguage()` returns `t` (dictionary) and `l()` (picks the active language from a `Localized` value).

## Content

All content is in `src/data/*.ts`. To add or change a project, follow [docs/content-guide.md](docs/content-guide.md): a new project currently touches several files besides `projects.ts`.

Content rules the tests enforce:

- Every claim has to be verifiable. Projects carry a `status` (`verified-production`, `verified-demo`, `verified-code`, `pending-verification`, `provisional`) and optional `disclaimers`.
- English and Arabic must stay in step: every `Localized` field needs both languages.
- No plaintext email addresses or `mailto:` links anywhere in client code or data.

## Deployment

Vercel is the target. Set every variable above in the project settings, with `TRUSTED_PROXY_STRATEGY=vercel`, and deploy `main`. [docs/milestone-8-handoff-report.md](docs/milestone-8-handoff-report.md) has the Resend domain and Upstash setup steps.

## Documentation

| Doc | Contents |
| --- | --- |
| [docs/content-guide.md](docs/content-guide.md) | How to add or edit projects and other content |
| [docs/milestone-8-handoff-report.md](docs/milestone-8-handoff-report.md) | v1.0 release report: architecture, security model, launch checklist, known limits |
| [docs/superpowers/](docs/superpowers/) | Plans, specs and evidence matrices for each milestone (history of how the site was built) |
| `CLAUDE.md` / `AGENTS.md` | Instructions for coding agents |
