@AGENTS.md

# Portfolio: notes for coding agents

Bilingual (en / ar) Next.js 16 portfolio. Start with `README.md` for stack and structure, and `docs/content-guide.md` before touching anything in `src/data/`.

## Commands

- `npm run dev`, `npm run lint`, `npx tsc --noEmit`, `npm test`
- 3 browser contract tests fail unless a dev server is running and the Windows `CHROME_PATH` in those tests resolves. Report them as environment failures, not regressions.

## Conventions

- **Next.js 16**: the request interceptor is `src/proxy.ts` (exported `proxy`), not `middleware.ts`. `params` is a Promise. Check `node_modules/next/dist/docs/` before using any framework API.
- **Routing**: English pages are served at clean URLs and rewritten to `/en/*`; Arabic is `/ar/*`. A new top-level path that must not be localized (an admin page, a new API) has to be excluded in the `proxy.ts` matcher.
- **Bilingual parity**: every user-facing string is `Localized` (`{ en, ar }`) in `src/data/`, or a dictionary key present in both `src/i18n/dictionaries/en.ts` and `ar.ts`. Check RTL layout for any UI change.
- **Truthfulness**: content is audited, and tests in `tests/projects/data-integrity.contract.test.ts` enforce wording limits. Don't invent metrics, features or links. Use `status` and `disclaimers`.
- **Privacy**: no plaintext email or `mailto:` in client code or data.
- **Design tokens**: colors are in `src/app/globals.css` under `@theme` (obsidian, graphite, champagne, teal, ivory, sand). Reuse them; don't add raw hex values in components.
- **Motion**: respect `prefers-reduced-motion` (`tests/milestone-8/reduced-motion`).
- **Tests**: contract tests use `node:test` + `node:assert`, are named `*.contract.test.ts`, and live under `tests/<area>/`. Write the test first for new behavior.
- **Process**: plans and specs go in `docs/superpowers/plans/` and `docs/superpowers/specs/` as `YYYY-MM-DD-<topic>.md`.
