# Project videos: design

**Date:** 2026-12-30
**Status:** Approved by the owner on 2026-12-30. The build plan is `docs/superpowers/plans/2026-12-30-project-videos.md`.
**Scope:** Siyana, Mishwar and Dukkanak. The other three projects can get their videos later, without new code.

## 1. Why

The owner improved three projects and made a video for each one, in Arabic and in English, plus a silent loop and a cover. All six videos are on YouTube. The portfolio still tells the old story: long technical sentences, a project called "Apartment Maintenance Marketplace", and a map with stops that are closed today.

A visitor, often a recruiter with a few minutes, should understand each project without reading much, enjoy it, and want to try the real app.

## 2. Goals

1. A visitor can watch each project in about two minutes, on the site or on YouTube, in Arabic or English.
2. The cards show moving pictures, inside the site's own light.
3. The texts tell the same story as the videos. Every claim is one the code proves.
4. A video for another project needs one command and two YouTube links.

### Not part of this

- Videos for Masar, Orbit and University Issues.
- YouTube's player inside the page, view counts, or any other tracking.
- New recordings, or any change to the films.
- Any change to the original projects or to the `portfolio-videos` folder. Both are only read.

### What would make this a failure, even if it works

- A visitor who never presses play still downloads a film.
- Sound that starts by itself, or movement for people who turned movement off.
- A page that loads something from another site. The privacy page promises that there is no tracking.
- A claim that no code proves, or a map that shows a closed stop as a place to travel to.

## 3. Constraints

- **Public repository.** Everything in it stays in its history. The pictures and films show made-up people and data only.
- **Security rules** (`src/lib/security-headers.ts`): pages load nothing from other sites. Own films are allowed already.
- **Both languages** for every text, and right-to-left layout.
- **Content lives in `content/`**, is edited in the dashboard, and is checked when the site is built. Components never name a project.
- **Pages are rendered again once a day on Vercel**, where the files in `public/` cannot be read. So everything a page has to know about a film is in `content/`.
- **Wording rules** in `tests/content/wording.contract.test.ts` and `tests/projects/data-integrity.contract.test.ts` stay.
- Mishwar never says that a road is safe.
- The owner's own open change in `next.config.ts` stays out of every commit.

## 4. Approaches

The question was where the full videos play from. In every case "Watch on YouTube" sits beside the video.

| | For | Against |
| --- | --- | --- |
| **A. The site's own files, in the repository** (picked) | Starts at once, in the site's own style. Nothing comes from another site, so the privacy page stays true. No suggested videos at the end | The repository grows by about 200 MB, for good. Uses the site's own traffic: about 4,000 complete views a month on Vercel's free plan |
| B. YouTube's player in the page | No files to keep. YouTube counts the views | Loads scripts and cookies from Google. The security rules and the privacy page would both have to change. Shows other people's videos at the end |
| C. The site's own files in Vercel's storage | The repository stays small | The free plan allows 10 GB of traffic a month, and then the files are blocked for 30 days. One more thing to look after |

The owner picked A. C is the way out if Vercel refuses files of this size. The preview of the pull request will show that.

## 5. The design

Points 1 to 7 are what the owner approved. Lines that start with **My call** were decided while writing this down.

### 5.1 Cards on the home page and on the projects page

- A project with a film shows its cover: in gold in the dark, in its real colours in the light.
- When the light opens, the silent loop plays inside it, in the language of the page. On a computer the light opens under the mouse or with the keyboard. On a phone it opens while scrolling, when the picture is near the middle of the screen.
- A small button on the picture stops the loop.
- Visitors who save data, are on very slow internet (2g) or turned movement off see only the picture.

**My calls**

- The loop is downloaded only when it is about to play, and not for a card that only passes by, under the pointer or while scrolling. It fades in when its first picture is ready and fades out with the light, so the card never flashes.
- Only one loop plays at a time.
- The stop button stops the loops on every card, until the page is loaded again. It is not remembered on the visitor's device, because the privacy page lists everything that is.
- Slow connections (2G and 3G, where the browser tells us) count as saving data.
- The captions of the loops are at the bottom, so the stop button is in an upper corner, and nothing else is on the picture.
- In browsers that cannot open the light while scrolling, it opens together with the loop.
- The special drawings of Mishwar and Dukkanak leave the cards. Dukkanak's awning and Mishwar's map stay on their project pages.

### 5.2 The watch button

- "Watch the video · 2:01" opens the video right there, in the language of the page, with a switch to the other language.

**My calls**

- On a card it is the main button of the bottom row and takes the place of the gold hint ("Run an order yourself"). The rest of the card still leads to the project page.
- The film plays in a window over the page, with sound, because the visitor asked for it. Below the film: the language switch, "Watch on YouTube" and the way to the project page.
- The Escape key, a close button, or a press beside the film closes it. The focus goes back to the button.
- The controls are the browser's own. People know them, and they work with a keyboard, a screen reader and full screen.

### 5.3 The project page

- The same video, large, under the project's name.
- It ends with "Open the live app" and "Watch again".
- Phones get a smaller file.

**My calls**

- Before it plays, the film shows the cover under the light, with a large play button in the middle.
- The header gets the same watch button beside "Open the live app". It brings the film into view and starts it. On a normal laptop the upper part of the film is visible as soon as the page opens.
- The language switch starts the other film from its beginning. "Watch on YouTube" always leads to the language that is shown.
- A project without a live app ends with "Watch again" alone.
- The film leaves full screen at the end, so that the two buttons are seen.
- When a film cannot be loaded, the page says so at once, points to YouTube and offers to try again.
- While a film waits for its next pictures, it says that it is loading. After 15 seconds it says that the internet is slow and points to YouTube, but goes on loading. After 60 seconds the download ends and the visitor can try again; Safari never reports a lost connection by itself. Only waiting counts: not a pause, and it starts again from zero when the film plays for at least a second. Less is a twitch: on a very slow line Chrome shows half a second now and then, and would go on like that for hours.
- Whether a film plays is read from its own time, not from the browser's events: when Safari runs out of pictures on a slow line, it says "waiting", at once "playing", and then stands still without a word. After a jump it says "waiting" 4 to 8 seconds late. After giving up, Safari still finishes the small piece that it is reading (about 0.2 MB after a jump); nothing a page does stops that.
- Trying again goes on where the film stopped. What was downloaded is used again if the browser kept it.
- When a film opens in the window, a card that is still downloading its loop stops, so that the film has the whole line.

### 5.4 Texts

All three projects are written again, in both languages, told like the videos: Salma's sink, Rana's ride, Huda's last bag. The technical part follows, with only what the code proves.

| Project | What is out of date today |
| --- | --- |
| Siyana | The name, the general sentences about "maintenance requests", and everything about the lit window is missing |
| Mishwar | Automatic deployment and Dokku (GitHub runs the checks, the owner starts the deploy by hand), stops that are closed, and the booking that waits on the phone is missing |
| Dukkanak | The number of tests, and the last bag is missing |

Numbers from GitHub's latest checks: Siyana 802 tests (556 for rules and database, 246 in the browser), Mishwar 1,581 (1,304 PHP, 261 for the scripts on the phone, 16 in the browser), Dukkanak 2,684 (2,491 Pest, 193 Vitest). The texts round them down ("800+"), so that they stay true when tests are added.

**My calls**

- The visitor reads the story in the overview and the problem. Role, architecture, features and lessons stay in their places on the page.
- The link to GitHub's checks is called "Automated checks" instead of "CI/CD Pipeline".
- `period` is a hidden field: Siyana and Mishwar say "2024", but their first commits are from autumn 2026. Only the owner knows which one is right, so the field stays as it is and the owner is asked.

### 5.5 Name and order

- "Apartment Maintenance Marketplace" becomes "Siyana | صيانة". The address stays `/projects/apartment-marketplace`, so old links keep working.
- The three projects with videos come first on the home page, and in the same order in the project list: Dukkanak, Mishwar, Siyana, then Masar, Orbit and University Issues.

### 5.6 Demos

**Mishwar: book Rana's seat with the internet off.** The booking waits on the phone, then sends itself, once.

1. The visitor turns the internet off and books a seat in Sami's car, from the coast of Deir al-Balah to the port of Gaza, for ₪10.
2. The phone says "Not sent yet (1)". The server has no booking.
3. The internet comes back. The booking sends itself. The server has one booking, a seat less is free, and Rana sees Sami's number.
4. **My call:** the visitor can also lose the server's answer. The phone sends the booking again, the server knows it by its mark, and there is still only one. That is what the code does (`resources/js/outbox.js`, `BookingController`), and it is the interesting part for an engineer.

The rules of this demo are a small tested file of their own, like the ones of the order demo. The map shows only stops that are open in the app, without a number that gets old, and the trip runs along the coastal road.

**Dukkanak: sell Huda's bag instead of baklava.** There is one bag on the shelf, "only one with this pattern", for ₪120. The steps and rules stay as they are; the texts talk about the bag.

The phone pictures on both pages become the ones from the newest version of the apps: Rana's waiting booking, and the bag in Huda's store.

### 5.7 Later projects

- One command prepares a new video, and the owner adds its YouTube links in the dashboard.

**My calls**

- `npm run film -- <slug> <folder>` reads the finished files of the video project, makes the web versions, copies the covers, and writes the lengths into the project's file.
- The dashboard shows the two YouTube links first. The values the command writes are below them, with a note to leave them alone.
- The build stops with a clear message when a film is named but its files are missing, as it does for pictures today.

### 5.8 Small things that come with it

**My calls**

- **For Google:** each project page describes its film in the page data (`VideoObject`), so the video can appear in search results.
- **YouTube channel:** a link in the footer beside GitHub and LinkedIn, and in the data about the owner.
- **Shared links:** the picture of a shared project link shows the new cover, with a small play sign and the length.

## 6. The files of a film

| File | For | Size |
| --- | --- | --- |
| `public/films/<slug>/<language>.mp4` | Computers and tablets, 1080p | 20 to 25 MB |
| `public/films/<slug>/<language>-small.mp4` | Phones, 720p | about 10 MB |
| `public/films/<slug>/<language>-tiny.mp4` | Slow connections (3g and slower) and visitors who save data, 480p | about 5 MB |
| `public/films/<slug>/<language>-loop.mp4` | The cards, silent, 10 seconds | under 1 MB |

- H.264 with 30 pictures a second plays in every browser. A second, newer format would save traffic but double the files in the repository.
- The tiny file came later, when the owner tried the site on their own slow internet. The small one plays well at 700 kbit/s, but at 400 it stopped 12 to 16 times. The tiny one has a strict limit of 350 kbit/s, picture and sound together. 540p with the same limit was hardly sharper.
- Safari and Firefox don't tell how fast the internet is. There, phones get the small file and computers the full one.
- They are outside `public/assets`, because that folder is read completely each time the site starts.
- Browsers may keep them for a year. A replaced film gets a new address, like the pictures.

In the project's file:

```json
"film": {
  "youtube": { "en": "https://youtu.be/…", "ar": "https://youtu.be/…" },
  "seconds": { "en": 115, "ar": 122 },
  "date": "2026-12-30",
  "version": "3f2a9c1b"
}
```

`seconds` is the length shown on the buttons. `date` is the day the film came to the site; Google asks for it. `version` changes when the files change, and is part of their address.

## 7. Left to the builder

- The exact encoding settings, within the sizes above, as long as text on the app screens stays sharp and dark areas stay smooth.
- Exact sizes, positions and movement, in the existing style.
- How the parts are split into components.

## 8. Done means

1. Lint, types, build and all tests pass, with new tests for every rule above.
2. Both languages are looked at on a phone, a tablet and a computer, including the window over the page and the end of the film.
3. Real playback is tested: start, language switch, end, watch again, close, loop, stop button, movement off, saving data.
4. Safari and Firefox are checked on GitHub's machines, because the light changed.
5. A visitor who only looks at a page downloads no film.
6. The owner sees a preview first and decides when it goes live.
