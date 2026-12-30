# Project videos: implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Show the videos, loops and covers of Dukkanak, Mishwar and Siyana on the site, with new texts and demos that tell the same stories.

**Architecture:** A new content field `film` says which projects have a video. The files are in `public/films/<slug>/` and get their address from one small helper, `src/lib/films.ts`. Cards play the silent loop inside the existing light and open the film in a window; the project page plays the same film in place. One command, `npm run film`, makes the web versions of a new video.

**Tech Stack:** Next.js 16.5 (App Router), React 19, Tailwind 4, Keystatic, `node:test` with `puppeteer-core`, ffmpeg (only on the owner's computer).

**Spec:** `docs/superpowers/specs/2026-12-30-project-videos-design.md`

## Global constraints

- Branch `feat/project-videos`. Commit by path. `next.config.ts` has the owner's open change: never commit or revert it. Nothing is merged by the builder.
- `/home/nabil/agent-workspace/{mishwar,apartment-maintenance-marketplace,Dukkanak,portfolio-videos}` are only read.
- Pages load nothing from other sites. No YouTube player, no tracking, nothing new stored in the browser.
- No film or loop is downloaded before the visitor presses play or the light opens on a card.
- Every text exists in English and Arabic. The Arabic follows "Arabic voice" in `docs/content-guide.md`. Mishwar never says that a road is safe.
- Components never name a project; colours come from the tokens; pictures go through `Picture`.
- Movement stops with `prefers-reduced-motion`.
- Read `node_modules/next/dist/docs/` before using a framework API.
- Test servers start with blanked mail and storage settings.

## Review focus

The spec does not say what happens in these cases. Each one has a test in the task named.

1. The phone refuses to start a loop (iPhone in Low Power Mode): the picture stays, no error (Task 4).
2. The visitor opens, closes and switches quickly: at most one film is heard (Task 5).
3. The visitor follows a link inside the window while the film plays: the sound stops and the next page scrolls (Task 5).
4. The visitor presses "Watch the video" before the scripts have arrived: YouTube opens (Task 5).
5. The owner saves only one of the two YouTube links: the site leaves out the missing one and still builds (Task 1).

## Files

| File | Job |
| --- | --- |
| `src/lib/films.ts` | Client-safe: addresses, length as text, which file fits the device |
| `src/lib/content/films.ts` | Server only: stops the build when a named film has no files |
| `scripts/film.ts`, `scripts/lib/film.ts`, `scripts/lib/mp4.ts` | The command, its steps, and a reader for the facts inside an mp4 |
| `src/components/films/loops.ts` | Which loop may play |
| `src/components/films/FilmLoop.tsx`, `LoopButton.tsx` | The loop inside the light, and the button that stops it |
| `src/components/films/FilmPlayer.tsx` | Film, language switch, end and error; used by the window and the page |
| `src/components/films/WatchLink.tsx`, `FilmWindow.tsx` | The watch button, and the window over the page |
| `src/components/projects/demos/booking-machine.ts`, `BookingDemo.tsx` | Rana's booking (replaces `NetworkDemo.tsx`) |

---

### Task 1: The content field `film`

**Files:** modify `src/data/types.ts`, `keystatic.config.ts`, `src/lib/content/validate.ts`, `src/lib/content/normalize.ts`, `tests/content/keystatic-schema.contract.test.ts`; create `src/lib/films.ts`, `tests/content/film.contract.test.ts`

**Interfaces (produces):**

```ts
// src/data/types.ts
export interface ProjectFilm {
  youtube: Partial<Localized>;
  seconds: Localized<number>;
  date: string;     // YYYY-MM-DD
  version: string;  // 8 hex characters
}
// Project gets: film?: ProjectFilm
export type FilmProject = Project & { film: ProjectFilm; cover: ProjectPicture };

// src/lib/films.ts
export type FilmSize = "full" | "small" | "loop";
export function hasFilm(project: Project): project is FilmProject;
export function filmUrl(project: Pick<FilmProject, "slug" | "film">, locale: Locale, size: FilmSize): string;
export function filmLength(seconds: number): string;
export function savesData(): boolean;          // browser only
export function filmSize(): "full" | "small";  // browser only
```

- [ ] **Step 1: Write the failing tests** in `tests/content/film.contract.test.ts`

```ts
const film = { youtube: { en: "https://youtu.be/a", ar: "https://youtu.be/b" }, seconds: { en: 121, ar: 144 }, date: "2026-12-30", version: "3f2a9c1b" };

test("A film has two lengths, a day and a version", …)          // valid passes; seconds.en: 0, date "30.12.2026", version "" each name their field
test("A film needs the wide picture it stands in", …)            // no cover → /film needs a wide picture/
test("YouTube links are optional, one by one, and only YouTube", …) // {} and { ar } pass; "https://example.com/x" and "http://youtu.be/a" fail
test("Links without the files say which command to run", …)     // only youtube given → /npm run film/
test("The dashboard's empty video field is no film", …)         // normalizeProject({ film: { youtube: {}, seconds: {} } }) and { film: { youtube: { en: null }, seconds: { ar: null }, date: null, version: "" } } → no film key
test("One missing YouTube link stays missing", …)               // { en: "https://…", ar: null } → { en: "https://…" }
test("Each file of a film has its own address, with the version", …)
//   "/films/dukkanak/en.mp4?v=3f2a9c1b", "/films/dukkanak/ar-small.mp4?v=3f2a9c1b", "/films/dukkanak/ar-loop.mp4?v=3f2a9c1b"
test("A length reads like on a clock", …)                        // 121 → "2:01", 60 → "1:00", 9 → "0:09"
```

- [ ] **Step 2: Run** `npx tsx --test tests/content/film.contract.test.ts`. Expected: fails, `src/lib/films` does not exist.
- [ ] **Step 3: Add the type, the validator rule and the normalizer rule.** YouTube links: `https://youtu.be/…`, `https://www.youtube.com/…` or `https://youtube.com/…`. A film with links but no `version` gives `film has no files yet: run "npm run film -- <slug> <folder>"`.
- [ ] **Step 4: Add the dashboard field** `film` after `phone`, label "Video". First the two links ("YouTube, English video", "YouTube, Arabic video"), then `seconds`, `date`, `version` with the description "Filled in by `npm run film`. Leave these as they are."
- [ ] **Step 5: Write `src/lib/films.ts`.** `savesData()` is true with `navigator.connection.saveData`, with `effectiveType` `slow-2g`, `2g` or `3g`, or with `(prefers-reduced-data: reduce)`. `filmSize()` is `"small"` when `savesData()` or when the shorter side of `window.screen` is under 700.
- [ ] **Step 6: Run** the new tests and `tests/content/*.contract.test.ts`. Expected: pass (add `"film"` to the optional keys in the schema test).
- [ ] **Step 7: Commit** `feat(content): a field for project videos`.

### Task 2: Serving the files

**Files:** modify `src/proxy.ts`, `src/lib/security-headers.ts`, `src/app/api/pictures/night/[...path]/route.ts`; create `src/lib/content/films.ts`, `tests/films/files.contract.test.ts`

**Interfaces (produces):**

```ts
// src/lib/content/films.ts
export const FILM_FILES: string[]; // en.mp4, en-small.mp4, en-loop.mp4, ar.mp4, ar-small.mp4, ar-loop.mp4
export function assertFilms(projects?: Project[], publicDir?: string): void; // throws ContentValidationError
```

- [ ] **Step 1: Write the failing tests**

```ts
test("A film without its files stops the build and says what to do", …) // /films\/x\/en-small\.mp4 is missing.*npm run film/
test("Films are kept for a year and are not a page of the site", …)
//   securityHeaders() has { source: "/films/:path*" } with "public, max-age=31536000, immutable"
//   the matcher in src/proxy.ts does not match "/films/x/en.mp4", and still matches "/filmstar"
```

- [ ] **Step 2: Run them.** Expected: fail.
- [ ] **Step 3: Implement.** Call `assertFilms()` beside `assertPictures()` in the night route, which runs during the build. Never read `public/films` from a page: Vercel would pack the films into its server functions.
- [ ] **Step 4: Run them.** Expected: pass. **Commit** `feat(films): serve the films and check them when building`.

### Task 3: The command, and the films of the three projects

**Files:** create `scripts/film.ts`, `scripts/lib/film.ts`, `scripts/lib/mp4.ts`, `tests/scripts/film.contract.test.ts`, `tests/fixtures/film.mp4`, `tests/fixtures/film-silent.mp4`, `public/films/**`; modify `package.json` (`"film": "tsx scripts/film.ts"`), the three project files and their covers

**Interfaces (produces):**

```ts
// scripts/lib/mp4.ts
export interface FilmFacts { seconds: number; width: number; height: number; sound: boolean; startsFast: boolean }
export function readFilm(file: string): FilmFacts; // reads the mvhd, tkhd and hdlr boxes; startsFast: moov stands before mdat
// scripts/lib/film.ts
export async function prepareFilm(slug: string, folder: string, options?: { root?: string; ffmpeg?: string; today?: string }): Promise<{ files: { name: string; bytes: number }[]; missingLinks: Locale[] }>;
```

Files it reads from `folder` (`<id>` is the folder's name): `<id>.mp4` (Arabic), `<id>-en.mp4`, `<id>-loop.mp4`, `<id>-loop-en.mp4`, `covers/cover-ar.webp`, and `covers/cover-en.webp` when it exists.

| Version | ffmpeg settings, all H.264 `yuv420p`, `-preset slow`, `-r 30`, `+faststart` |
| --- | --- |
| full | 1920 × 1080, `-crf 23`, AAC 128k |
| small | 1280 × 720, `-crf 25`, AAC 96k |
| loop | 1280 × 720, `-crf 27`, no sound |

- [ ] **Step 1: Write the failing tests** with a stand-in ffmpeg, a script that copies a fixture to its last argument

```ts
test("The reader finds length, size, sound and fast start", …)      // the two fixtures: 1 s, 64 × 36, with and without sound
test("The command makes six files, copies the covers and fills in the film", …)
//   film.seconds, date = today, version = /^[0-9a-f]{8}$/, cover.image from cover-en, cover.imageAr from cover-ar; other fields and YouTube links unchanged
test("With one cover, both languages use it", …)                    // cover.image from cover-ar, no imageAr
test("Running it again without a change keeps the day and the version", …)
test("A missing video, an unknown project and a missing ffmpeg are named, and nothing is written", …)
test("The films on the site are ready for the web", …)
//   for every project with a film: six files; en/ar within 1 s of film.seconds; full 1080 high and small 720 high with sound; loop 720 high without sound and under 1 MB; startsFast; no file over 30 MB
```

- [ ] **Step 2: Run them.** Expected: fail.
- [ ] **Step 3: Implement.** Look for ffmpeg in `FFMPEG_PATH`, then `PATH`, then `node_modules/@remotion/compositor-*/ffmpeg` in `folder` or above it (that one needs its own folder in `LD_LIBRARY_PATH`). Run at the lowest priority, write to a temporary folder first, check with `readFilm`, then move. The version is made from the six files. Print the sizes and which YouTube links are missing.
- [ ] **Step 4: Run the first five tests.** Expected: pass. **Commit** `feat(films): one command prepares a new video`.
- [ ] **Step 5: Prepare the real films** in the background: `apartment-marketplace` from `projects/siyana`, `meshwar` from `projects/mishwar`, `dukkanak` from `projects/dukkanak`. Add the six YouTube links, the cover texts in both languages, and the light: Siyana 78/51, Mishwar 41/53, Dukkanak 11/67.
- [ ] **Step 6: Look** at three moments of each film in both sizes beside the original, and check that all files together are under 200 MB. Run the last test. **Commit** `feat(films): the videos of Dukkanak, Mishwar and Siyana`.

### Task 4: The cards

**Files:** create `src/components/films/loops.ts`, `FilmLoop.tsx`, `LoopButton.tsx`, `tests/films/loops.contract.test.ts`, `tests/films/cards.contract.test.ts` (browser); modify `ProjectTile.tsx`, `art/ProjectArt.tsx`, `art/Awning.tsx`, `SelectedWorkSection.tsx`, `src/app/light.css`, both dictionaries, `tests/light/tiles.contract.test.ts`

**Interfaces (produces):**

```ts
// src/components/films/loops.ts
export interface Loop { play(): void; pause(): void }
export function createLoops(): {
  want(loop: Loop, now?: boolean): void; // now: the pointer or the keyboard is on it
  leave(loop: Loop): void;
  ended(loop: Loop): void;               // tiles side by side take turns
  hold(): () => void;                    // a film is open; call the result to let go
  toggle(): void;                        // the visitor's button
  stopped(): boolean;
  subscribe(listener: () => void): () => void;
};
export const loops: ReturnType<typeof createLoops>;
```

- [ ] **Step 1: Write the failing tests for the rules**

```ts
test("Only one loop plays at a time", …)          // want(a), want(b): a plays. leave(a): b plays
test("The one under the pointer goes first", …)   // want(a), want(b, true): a pauses, b plays. leave(b): a plays
test("Two side by side take turns", …)            // ended(a) → b plays; ended(b) → a plays; alone: ended(a) → a plays again
test("The button stops them all until it is pressed again", …)
test("Nothing moves behind an open film", …)      // hold(): pauses; want(b) does not play; release: plays
```

- [ ] **Step 2: Run, implement `loops.ts`, run again.** Expected: pass.
- [ ] **Step 3: Write the failing browser tests** (`cards.contract.test.ts`)

```ts
test("Looking at the home page downloads no video", …)              // desktop, scrolled to the end, pointer still: no request to /films/
test("The pointer on a card plays its silent loop, and leaving stops it", …) // one request, en-loop.mp4; muted; not paused; then paused
test("The Arabic page plays the Arabic loop", …)
test("On a phone the loop plays in the middle of the screen, one at a time", …)
test("The button stops every loop, and is large enough for a finger", …)     // ≥ 44 px
test("Without movement, or with data saving, a card stays a picture", …)     // no request to /films/
test("A phone that refuses to play keeps the picture and reports nothing", …) // play() rejects: no page error, the video stays invisible
```

- [ ] **Step 4: Implement.** A project with a film uses the plain picture scene with its own light. Remove the storefront and map scenes from the cards with their styles, and the `cues`; the hint is `readCase` for every project without a film. `FilmLoop` sits inside `.lamp`, listens on its `.tile`, and waits 150 ms after the pointer arrives. Scrolling mode uses the media query of `light.css` (`(hover: none), (max-width: 1023px)`) and the middle 30 % of the screen. While a loop plays, its tile has `data-lit`; browsers without `animation-timeline` open the light with it. `LoopButton` stands in the upper end corner, outside the light.
- [ ] **Step 5: Give the first row of the home page two equal halves** at the height of the second row, because loops are 16:9 and a narrow box cuts their words. The third row stays 5 to 7.
- [ ] **Step 6: Run** the new tests, `tests/light`, `tests/home`, `tests/milestone-8`. Look at the home page at 1440, 1024, 768 and 390 px in both languages. Mishwar's map credit is fully visible. **Commit** `feat(films): the cards show moving pictures in the light`.

### Task 5: The film, and its window

**Files:** create `src/components/films/FilmPlayer.tsx`, `WatchLink.tsx`, `FilmWindow.tsx`, `index.ts`, `tests/films/window.contract.test.ts` (browser); modify `ProjectTile.tsx`, both dictionaries

**Interfaces (produces):**

```ts
export interface FilmPlayerHandle { start(): void }
export function FilmPlayer(props: {
  project: FilmProject;
  autoStart?: boolean;         // the visitor has already pressed a button
  children: React.ReactNode;   // the picture behind the film
  extra?: React.ReactNode;     // more links in the row under it
  ref?: React.Ref<FilmPlayerHandle>;
}): React.ReactElement;
export function WatchLink(props: { project: FilmProject; onWatch: () => void; className?: string }): React.ReactElement;
export function WatchFilm(props: { project: FilmProject }): React.ReactElement; // WatchLink and window, for a card
```

Words, `projects.film` in both dictionaries:

| Key | English | Arabic |
| --- | --- | --- |
| `watch` | Watch the video | شاهد الفيديو |
| `youtube` | Watch on YouTube | شاهده على YouTube |
| `again` | Watch again | شاهده مرة أخرى |
| `close` | Close the video | أغلق الفيديو |
| `language` | Language of the video | لغة الفيديو |
| `failed` | The video could not be loaded. | تعذّر تحميل الفيديو. |
| `retry` | Try again | حاول مرة أخرى |
| `stopLoops` | Stop the moving pictures | أوقف الصور المتحركة |
| `playLoops` | Play the moving pictures | شغّل الصور المتحركة |

`liveDemo` becomes "Open the live app" / «جرّب التطبيق» everywhere, and `openStore` goes.

- [ ] **Step 1: Write the failing browser tests**

```ts
test("The button on a card opens the film with sound, in the language of the page", …) // dialog open; en.mp4; not muted; currentTime grows; focus inside
test("The other language starts from the beginning", …)
test("Escape, the close button and a press beside the film close it; the focus goes back", …) // the video no longer loads or plays
test("Opening, closing and switching quickly leaves one film at most", …)   // review focus 2
test("A link in the window ends the film and the next page scrolls", …)      // review focus 3
test("Before the scripts arrive, the button leads to YouTube", …)            // review focus 4, with JavaScript off
test("A phone gets the small file", …)
test("At the end come the live app and watching again", …)                   // jump to the last half second; both buttons; again → plays from 0
test("A project without a live app ends with watching again alone", …)       // rendered on the server, state "ended"
test("When a film cannot be loaded, the window says so and points to YouTube", …) // request answered with 404
test("Without a YouTube link nothing points to YouTube", …)                  // rendered on the server with youtube: {}
```

- [ ] **Step 2: Implement.** `<dialog>` with `showModal()`. Open it with `flushSync`, so that `play()` runs inside the press. `WatchLink` is a link to YouTube that plays here instead; with Ctrl or without scripts it stays a link. Without a YouTube address it is a button. `<video controls playsInline preload="none">` gets its address only in `start()`. On closing, the address is removed so the download stops. At the end the film leaves full screen. `loops.hold()` while a film is open.
- [ ] **Step 3: Run** the tests, look at the window on 1440 × 900, 390 × 844 and 844 × 390 in both languages. **Commit** `feat(films): watch the video on the page or on YouTube`.

### Task 6: The project page

**Files:** modify `CaseStudyView.tsx`, `CaseStudyHeader.tsx`, `src/app/[locale]/projects/[slug]/page.tsx`, `src/lib/seo.ts`; create `tests/films/project-page.contract.test.ts` (browser)

**Interfaces:** consumes `FilmPlayer`, `WatchLink`. Produces `filmData(project: FilmProject, locale: Locale): object` in `src/lib/seo.ts`.

- [ ] **Step 1: Write the failing tests**

```ts
test("The button in the header starts the film and brings it into view", …)
test("The large play button starts it in place", …)
test("A visitor who only reads the page downloads no film", …)
test("Search engines get the film with its picture, length and day", …)
//   VideoObject: name, description, thumbnailUrl, uploadDate "2026-12-30T00:00:00+02:00", duration "PT2M1S", contentUrl ending in ar.mp4?v=… on the Arabic page
test("A project without a film looks as before", …) // no VideoObject, no watch button
```

- [ ] **Step 2: Implement.** Order for every project: header, film or pictures, overview, demo if there is one, the rest. The film stands 16:9 in the container; before it plays it is the cover in the light with a round play button in the middle. `fadeLight` goes, because the demo is no longer directly under the header. Projects with a film and a phone picture but no demo show the phone beside the overview.
- [ ] **Step 3: Run**, then check on 1440 × 900 that the top of the film is visible when the page opens. **Commit** `feat(films): the film on the project page`.

### Task 7: The texts

**Files:** modify the project files of `apartment-marketplace`, `meshwar`, `dukkanak`, `masar` (order only), both dictionaries, `tests/projects/data-integrity.contract.test.ts`, tests with the old name

Order and home order: Dukkanak 1, Mishwar 2, Siyana 3, Masar 4, Orbit 5, University Issues 6. `updatedAt` 2026-12-30.

| | English | Arabic |
| --- | --- | --- |
| Siyana, title | Siyana | صيانة |
| Siyana, tagline | Every repair in the building has a light. It goes out when the repair is done. | لكل عطل في البناية ضوء، ينطفئ حين يُصلَح. |
| Mishwar, tagline | Rides in Gaza, even offline. Book without internet, and the booking sends itself when it returns. | مواصلات غزة، حتى بلا إنترنت. احجز، ويُرسَل الحجز وحده حين يعود الاتصال. |
| Dukkanak, tagline | An online store for every small business in Gaza, and the last piece is never sold twice. | متجر إلكتروني لكل مشروع صغير في غزة، وآخر قطعة لا تُباع مرتين. |

- [ ] **Step 1: Write the failing tests**

```ts
test("The three stories are told in both languages", …) // overview + problem: Salma/سلمى, Rana/رنا, Huda/هدى
test("Nothing says that Mishwar deploys by itself or runs on Dokku", …) // no /dokku|continuous(ly)? deploy|نشر (تلقائي|مستمر)/i in the file and dictionaries
test("Test counts are rounded down from GitHub's last run", …) // "800+" / "1,500+" / "2,600+" and the Arabic forms; no 1,880
```

- [ ] **Step 2: Write the texts.** Overview and problem tell the story in short sentences. Every technical line must be provable from `portfolio-videos/projects/<id>/scenes.json` or the project's code; check "FrankenPHP worker mode" before keeping it. `cicdPipeline` becomes `checks`: "Automated checks" / «الفحوص الآلية».
- [ ] **Step 3: Run** `tests/projects tests/content tests/home tests/pictures/share*`; update the old name where a test only used it as an example. Read both languages aloud once. **Commit** `feat(content): tell the three projects like their videos`.

### Task 8: Rana's booking

**Files:** create `demos/booking-machine.ts`, `demos/BookingDemo.tsx`, `tests/light/booking-machine.contract.test.ts`; delete `demos/NetworkDemo.tsx`; modify `art/TransitMap.tsx`, `art/mishwar-map.json`, `CaseStudyView.tsx`, both dictionaries, `public/assets/projects/meshwar/phone/`

**Interfaces (produces):**

```ts
export type BookingAction = "disconnect" | "connect" | "book" | "flicker" | "restart"; // flicker: the internet returns for a moment and the answer is lost
export interface BookingState {
  online: boolean;
  phone: "none" | "waiting" | "confirmed";
  saved: number;  // bookings on the server
  sent: number;   // times the phone has sent it
  seats: number;  // free seats in Sami's car
  last: "start" | "offline" | "online" | "waiting" | "confirmed" | "sentItself" | "answerLost" | "sentAgain";
}
export const START: BookingState; // online, none, 0, 0, 3 seats, "start"
export function nextActions(state: BookingState): BookingAction[];
export function applyAction(state: BookingState, action: BookingAction): BookingState;
```

- [ ] **Step 1: Write the failing tests**

```ts
test("With internet, a booking is confirmed at once", …)          // saved 1, sent 1, seats 2
test("Without internet it waits on the phone and the server knows nothing", …) // waiting, saved 0, seats 3
test("When the internet returns, it sends itself", …)              // confirmed, saved 1, sent 1, "sentItself"
test("A lost answer means sent twice and saved once", …)           // flicker: waiting, saved 1, sent 1 → connect: confirmed, saved 1, sent 2, seats 2, "sentAgain"
test("No path leads to a second booking or a seat too few", …)     // every sequence of 6 actions: saved ≤ 1, seats = 3 - saved
test("The map shows no closed stop", …)                            // none of the 13 closed stops of the app's list of 2026-12-25
```

- [ ] **Step 2: Implement.** Trip `deir_al_balah_beach` → `gaza_seaport`, ₪10, on Sami's line along the coastal road. The map is drawn from the coordinates of the app's own list, from Khan Younis to Gaza City, with open stops only. Rana's phone and the server stand side by side with the connection between them. "Always works" and "Comes back with the network" stay, corrected. `aria-live` tells each step.
- [ ] **Step 3: New phone picture** from `portfolio-videos/public/app/mishwar/waiting.webp`, 780 wide.
- [ ] **Step 4: Run** the tests, `tests/site/pages*` and `tests/security/headers*`; look at both languages on a phone and a computer. **Commit** `feat(demo): book a seat with the internet off`.

### Task 9: Huda's bag

**Files:** modify `demos/order-machine.ts`, `demos/OrderDemo.tsx`, `demos/StorefrontDemo.tsx`, `Screens.tsx`, both dictionaries, `tests/light/order-machine.contract.test.ts`, `public/assets/projects/dukkanak/phone/`, `public/assets/projects/apartment-marketplace/phone/`; create `public/assets/images/star-bag.webp`; delete `public/assets/images/baklava.webp`

- [ ] **Step 1: Change the tests first:** `SHELF_SIZE` is 1; after `place` the shelf is 0; every path ends with 0 or 1 bags.
- [ ] **Step 2: Implement.** "The Star Bag" / «شنطة النجمة», ₪120.00, "Only one with this pattern". One large picture that fades when the bag is sold. Actions and rules stay; the notes talk about the bag, Maryam and Aya. The storefront section shows the phone alone, because the wide picture is already in the film above; the validator then needs only the phone picture for `storefront`.
- [ ] **Step 3: New phone pictures:** the bag in Huda's store (both languages) and Siyana's "Is it fixed?" (both languages), 780 wide.
- [ ] **Step 4: Run** the tests, look at both pages in both languages. **Commit** `feat(demo): sell the last bag`.

### Task 10: Shared links, YouTube channel, guide

**Files:** modify `src/lib/pictures/share.ts`, `src/data/personal.ts`, `Footer.tsx`, `ContactSidebar.tsx`, `MobileNav.tsx`, `StructuredData.tsx`, `docs/content-guide.md`, `CLAUDE.md`, `README.md` if it names a changed part

- [ ] **Step 1: Write the failing tests:** the shared picture of a project with a film differs from the same project without it, is 1200 × 630 and under 300 KB; the footer and the owner's data name `https://www.youtube.com/@nabil-dawud`.
- [ ] **Step 2: Implement.** A project with a film shows only its cover in the shared picture, with a play sign and the length that leave Mishwar's map credit free.
- [ ] **Step 3: Update the guide:** `film` in the field table, a "Videos" part with the command, the names of the files, the links in the dashboard and what to do when Vercel refuses a file; the changed meaning of `diagram`.
- [ ] **Step 4: Look** at the six shared pictures. **Commit** `feat(films): shared links show the video`.

### Task 11: The whole site

- [ ] **Step 1:** lint, types, build, all tests, in parallel where they do not need each other. Expected: all pass.
- [ ] **Step 2:** `grep -l films .next/server/app -r --include='*.nft.json'` finds nothing: no film is packed into a server function.
- [ ] **Step 3:** look at home, projects and the three project pages at 1440, 1024, 768, 390 and 320 px, in both languages; keyboard only; movement off; the window and the end of a film.
- [ ] **Step 4:** Safari and Firefox on GitHub's machines (memory "Safari and Firefox check"), because the light changed. Loops, window, language switch.
- [ ] **Step 5:** review the whole diff once with fresh eyes, then push and open the pull request. On the preview: a film plays, jumps to the middle, and has the one-year cache rule. The owner decides about the merge.
