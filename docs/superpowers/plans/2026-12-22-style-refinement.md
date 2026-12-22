# Style Refinement: Build Plan

**Date:** 2026-12-22
**Spec:** `docs/superpowers/specs/2026-12-22-style-refinement.md`

Two pull requests. The second builds on the first.

## PR 1: Pictures and content (`style/editable-pictures`)

The dashboard can change every picture, and Dukkanak joins the site. The look does not change yet.

| Task | Where |
| --- | --- |
| Portrait and its EN/AR description as a new dashboard entry | `content/profile.json`, `src/data/profile.ts` |
| `cover` and `phone` pictures on projects, with an optional Arabic version of the screen | the four files in CLAUDE.md, plus `content/projects/*.json` |
| Certificates: `image` replaces the text field `imagePlaceholder`; empty means the existing fallback | same, plus `CertificateLightbox.tsx` |
| File checks: exists, allowed type, 4 MB at most | `src/lib/content/pictures.ts` |
| Gold "night" version of each picture, made at build time | `src/lib/pictures/night.ts`, `src/app/api/pictures/night/[...path]/route.ts` |
| The portrait drawn with words, and its shadow, made at build time | `src/lib/pictures/portrait.ts`, `src/app/api/pictures/portrait/[variant]/route.ts` |
| Dukkanak, home order, Masar's link | `content/projects/` |

Why at build time: the owner uploads one normal picture. If the gold version had to be made by hand, every upload would break the effect. The routes are static, accept only the paths found in the content, and run once per deploy.

## PR 2: The new style (`style/spotlight`)

1. Tokens, type sizes, header and footer.
2. The light: `src/components/light/` (hero stage, tile lamp) and `src/app/light.css`.
3. Home page: hero, project rows, focus, journey with education and certificates, contact stage.
4. Project visuals: a registry from the content field `diagram` to a tile and a demo, so no component names a project.
5. Project pages, then the project directory with the same tiles.
6. Remove what the new design replaces: metric ribbon, floating badges, orbital ring, particle cursor.

## Checks for both

- `npm run lint`, `npx tsc --noEmit`, `npm test`, `npm run build`, and the browser tests against a running site.
- English and Arabic at 390, 768, 1024, 1440 and 1920 px: no sideways scrolling, no text over the face.
- Keyboard only, reduced motion, and no JavaScript: every project link still works.
- Frame rate while the light moves, compared with the site before the change.
