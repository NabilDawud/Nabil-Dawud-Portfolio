# Style Refinement and Dashboard Images

**Date:** 2026-12-22
**Status:** Approved by the owner on 2026-12-22, from the mockups. Decisions are in section 3; the build plan is `docs/superpowers/plans/2026-12-22-style-refinement.md`.

## 1. Goals

1. Refine the visual style of the site, in both English (LTR) and Arabic (RTL).
2. Let the owner change pictures from the Keystatic dashboard instead of in code.

## 2. Where pictures come from today

| Picture | Today | To make it editable |
| --- | --- | --- |
| Portrait | One file, `public/assets/images/nabil-dawud-portrait.webp`. The path is hard-coded in `HeroPortraitSlot.tsx` and `StructuredData.tsx`; the alt text is in both dictionaries | A new content entry with the image and its EN/AR alt text, read by both places |
| Certificates | `imagePlaceholder` is a plain text path. Both paths point to files that don't exist, so the site shows its illustrative fallback | Replace the text field with an image field; keep the fallback when it is empty |
| Projects | No image field | A new optional field (type, Keystatic, validator, normalizer), plus a place in the design to show it |
| Social preview | `og-image.png`, hard-coded in `seo.ts` and `layout.tsx` | Out of scope unless asked for |

Constraints:

- Dashboard uploads are committed to this public repository. Certificate scans must not show ID numbers or other private details.
- Uploads need a size limit and alt text in both languages.
- Existing rules stay: design tokens only, `prefers-reduced-motion`, and no invented project screenshots.

## 3. Decisions

1. **Style:** keep the dark and gold look, and make it distinctive.
2. **Hero:** a lamp lights the portrait. In the dark, the portrait is drawn with the names of the owner's projects and skills; where the light falls, the real photo shows. The light follows the pointer or a finger.
3. **Home page:** mostly projects, all six of them, in three rows. Dukkanak is first, at the same height as Mishwar beside it. Every picture is dim gold until the light opens it.
4. **Project pages:** the large screens and the demos live here, not on the home page. Dukkanak has an order you can run yourself; Mishwar has a network switch.
5. **Pictures:** the portrait, the certificates and the project pictures are all editable from the dashboard.
6. **Claims:** the unmeasured figures ("<120ms", "99.8%", "100%") come off the site.
7. **Orbit:** say it was built with a team, without naming anyone.
8. **Masar:** the public link is `https://masar.apps.taqat.academy/`.
9. **University Issues:** it has no public demo, so its picture is a drawing of the real approval route.

## 4. Outline

1. Agree the direction from mockups of the home page and one case study, in EN and AR, on phone and desktop. Done.
2. Write the implementation plan in `docs/superpowers/plans/`.
3. Build the editable images, then the style changes, as separate pull requests.
4. Check contrast, RTL, reduced motion and image loading before merging.
