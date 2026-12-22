# Style Refinement and Dashboard Images: Proposal

**Date:** 2026-12-22
**Status:** Proposed. Not started; needs the owner's decisions in section 3 before any design or code.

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

## 3. Decisions for the owner

1. **Which pictures?** Portrait only, or also certificates and projects.
2. **Style direction?** Refine the current dark and gold look, or design a new one.
3. **When?** Phase 5 (CV approval) is already built, so the earliest slot is right after it, before the phase 6 cleanup.

## 4. Outline once decided

1. Agree the direction from mockups of the home page and one case study, in EN and AR, on phone and desktop.
2. Write the implementation plan in `docs/superpowers/plans/`.
3. Build the editable images, then the style changes, as separate pull requests.
4. Check contrast, RTL, reduced motion and image loading before merging.
