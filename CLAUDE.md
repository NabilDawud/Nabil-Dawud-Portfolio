@AGENTS.md

# Portfolio: notes for coding agents

Bilingual (en / ar) Next.js 16 portfolio. Start with `README.md` for stack and structure, and `docs/content-guide.md` before touching `content/` or `src/data/`.

## Commands

- `npm run dev`, `npm run lint`, `npx tsc --noEmit`, `npm test`
- The browser contract tests (the ones that mention `TEST_BASE_URL`) need a running server. `.github/workflows/tests.yml` runs everything on each pull request. Chrome is resolved by `tests/support/browser-env.mjs` (`CHROME_PATH` overrides).

## Conventions

- **Next.js 16**: the request interceptor is `src/proxy.ts` (exported `proxy`), not `middleware.ts`. `params` is a Promise. Check `node_modules/next/dist/docs/` before using any framework API.
- **Routing**: English pages are served at clean URLs and rewritten to `/en/*`; Arabic is `/ar/*`. A new top-level path that must not be localized (an admin page, a new API) has to be excluded in the `proxy.ts` matcher.
- **Bilingual parity**: every user-facing string is `Localized` (`{ en, ar }`) in `src/data/`, or a dictionary key present in both `src/i18n/dictionaries/en.ts` and `ar.ts`. Check RTL layout for any UI change.
- **Content**: projects, skills, journey and certifications are JSON in `content/`. `src/lib/content/projects.ts` and `src/data/projects.ts` use `fs` and are **server only**: client components get projects as props. `src/data/index.ts` must never re-export projects (client components import that barrel). Never hard-code a project ID in components; use the content fields (`homeOrder`, `team`, `diagram`, ...). A new content field needs four changes together: the type in `src/data/types.ts`, the field in `keystatic.config.ts`, the check in `src/lib/content/validate.ts`, and (if Keystatic can save it empty) a rule in `src/lib/content/normalize.ts`. `tests/content/keystatic-schema.contract.test.ts` fails if the schema and the files drift apart.
- **Pictures**: uploaded from Keystatic to `public/assets/{projects,certificates,profile}` and checked by `src/lib/content/pictures.ts`. Their gold and word-drawn versions are made at build time by the static routes in `src/app/api/pictures/`; use `nightUrl()`, `portraitUrl()` and `shareUrl()`, never commit a hand-made version. Show pictures with `Picture` (`src/components/ui/Picture.tsx`), not `next/image`: it adds the version that makes a replaced picture show up.
- **Videos**: `npm run film -- <slug> <folder>` makes the files in `public/films/<slug>/` and fills the content field `film`; don't add or change them by hand. Show them with `src/components/films/`, and take addresses only from `filmUrl()` (`src/lib/films.ts`). A visitor downloads nothing before pressing play, except the silent loops, which stay off for reduced motion, data saving and 2g. Try changes to the player on slow internet too: `tests/support/slow-line.ts`. No page may read `public/films`, or Vercel packs the videos into its function: only the build checks them (`src/lib/content/films.ts`).
- **New projects**: use the `add-project` skill, or `npm run project:new -- <repo-url>` for just the draft. Projects stay `published: false` until the owner reviews them.
- **Truthfulness**: content is audited, and tests in `tests/projects/data-integrity.contract.test.ts` enforce wording limits. Don't invent metrics, features or links. Use `status` and `disclaimers`.
- **Privacy**: no plaintext email or `mailto:` in client code or data.
- **Security headers**: `src/lib/security-headers.ts`. The pages may load nothing from other sites; a script, picture or font from elsewhere is blocked until it is added there. The dashboard has looser rules, the CV approval page its own.
- **Design tokens**: colors are in `src/app/globals.css` under `@theme` (obsidian, graphite, champagne, teal, ivory, sand). Reuse them; don't add raw hex values in components.
- **The light**: `src/app/light.css` and `src/components/light/`. One lamp, moved with CSS variables (`--lx`, `--ly`, `--lr`); project drawings are picked by the content field `diagram`, never by project ID.
- **Motion**: respect `prefers-reduced-motion` (`tests/milestone-8/reduced-motion`).
- **Tests**: contract tests use `node:test` + `node:assert`, are named `*.contract.test.ts`, and live under `tests/<area>/`. Write the test first for new behavior.
- **Process**: plans and specs go in `docs/superpowers/plans/` and `docs/superpowers/specs/` as `YYYY-MM-DD-<topic>.md`.
