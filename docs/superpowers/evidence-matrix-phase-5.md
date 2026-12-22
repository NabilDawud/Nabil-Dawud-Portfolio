# Evidence Matrix: Phase 5, CV Approval from Email

**Date:** 2026-12-22 · **Branch:** `phase-5/cv-approval` · **Spec:** section 4.7

| # | Claim | How it was checked | Result |
| --- | --- | --- | --- |
| 1 | Links can't be forged or reused after expiry | `tests/cv/cv-approval.contract.test.ts`: tampered recipient, wrong secret, malformed tokens, 14-day boundary | Pass |
| 2 | Opening a link sends nothing | Same tests, and in a browser: no email and no Redis claim after opening the page | Pass |
| 3 | Approving sends the PDF once | Same tests, including two simultaneous approvals; in a browser, a second approval is refused | Pass |
| 4 | A failure is reported and can be retried | Resend error, missing PDF, a web page instead of a PDF, Redis down. In a browser: failed send, then "Try again" succeeds | Pass |
| 5 | The link can't be pointed at another host | Request with a forged host: the emailed link uses the configured site address | Pass |
| 6 | Incomplete setup changes nothing | Missing or short secret, missing or http PDF link, missing Redis: the request email arrives without a link | Pass |
| 7 | Visitor data stays off caches, search and referrers | Response headers checked in tests and on `next start` | Pass |
| 8 | The PDF can stay in a private Vercel Blob store | Tests: the store token is sent to private Blob hosts only, never to public Blob, look-alike or other hosts; without the token the request email has no button | Pass |
| 9 | Full suite, types, lint, build | 126 tests without a browser and 6 with one | 132 of 132, clean. Two browser tests hit page-load timeouts in earlier runs and passed when repeated |

The browser rehearsal ran the dev server against local stand-ins for Resend, Upstash and the PDF host, so no real email was sent.

**Not tested:** a real send through Resend with the real PDF, and the real Upstash database. Both need the owner's `CV_PDF_URL` and `CV_APPROVAL_SECRET`; the content guide ends its setup steps with that test.
