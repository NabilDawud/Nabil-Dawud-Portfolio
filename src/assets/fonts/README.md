# Fonts

The files of Google Fonts, cut into Latin, extended Latin and Arabic parts. All four are under the [SIL Open Font License 1.1](https://openfontlicense.org); the copyright and license notes are also inside each file.

| Files | Font | Copyright |
|---|---|---|
| `geist-*` | Geist 1.800, weights 100 to 900 in one file | 2024 The Geist Project Authors (https://github.com/vercel/geist-font) |
| `plus-jakarta-sans-*` | Plus Jakarta Sans 2.071, weights 500 to 800 in one file | 2020 The Plus Jakarta Sans Project Authors (https://github.com/tokotype/PlusJakartaSans) |
| `alexandria-*` | Alexandria 5.100, weights 500 to 800 in one file | 2022 The Alexandria Project Authors (https://github.com/Gue3bara/Alexandria) |
| `ibm-plex-sans-arabic-*` | IBM Plex Sans Arabic 1.101, one file for each weight | 2019 IBM Corp. |

- `src/app/fonts.css` has the rules that use them.
- `src/lib/fonts.ts` names the ones each language preloads.
- `tests/seo/fonts.contract.test.ts` checks both.
