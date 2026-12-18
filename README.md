# evzero.org

Personal site and project hub of Ritvik (evzero). Every public page is v4 (`css/v4.css` + `js/v4.js`); the old v3 look is gone.

Pure HTML / CSS / vanilla JS: drop it anywhere that serves static files.

## Pages

| URL                  | Source                  |
|----------------------|-------------------------|
| `evzero.org`         | `index.html`            |
| `/about`             | `about/index.html`      |
| `/projects`          | `projects/index.html`   |
| `/almond` `/clipped` `/securelabs` `/spice` `/qres` `/watchparty` `/valorant` | `<name>/index.html` |
| `/valorant/track` | the Valorant tracker itself (`?riot=name%23tag` opens a player) |
| `/sketch`            | discontinued: a short page with samples |
| `/clipped/buy` `/free` `/privacy` `/terms` `/refunds` | `clipped/<page>/index.html` |
| `/clipped/download/windows` | starts the installer download |
| `/ais`               | forwards to `/securelabs` (AiS was renamed; its repo README links here) |
| anything else        | `404.html`              |

## File layout

```
website-evzero/
├── index.html              ← home (v4): sticker logo, quote, release card, player, socials
├── about/index.html        ← about (v4): picture and name under glass, bio, socials
├── projects/index.html     ← projects (v4): the big word, then a spiral of cards (or a list)
├── almond/ clipped/ securelabs/ spice/ qres/ watchparty/ valorant/  ← project pages (v4)
├── valorant/track/         ← the tracker: a big search, then rank, peak and the last ten games
├── sketch/                 ← discontinued (v4), samples in assets/projects/
├── clipped/buy free privacy terms refunds download/windows/  ← clipped's own pages (v4)
├── ais/                    ← forwards to /securelabs
├── 404.html                ← v4, root paths because it is served at any depth
├── css/
│   ├── v4.css              ← every public page: tokens, silk, metal menu and pills, sound gate,
│   │                         deck, player, about, projects spiral, project pages, pricing, legal
│   └── common.css          ← frozen v2 sheet, only the sealed page still links it
├── js/
│   ├── v4.js               ← every public page: theme, silk shader, liquid metal, menu, deck,
│   │                         sound gate and click sounds, radio player, glass reveal, projects
│   │                         spiral, page swaps
│   ├── watchparty.js  player-web.js  ← the Watchparty room
│   ├── tracker.js          ← the Valorant tracker (valorant/track)
│   ├── clipped-free.js     ← the free day ads and key (clipped/free)
│   ├── clipped-buy.js      ← Pro checkout with Razorpay, not wired up until Pro is on sale
│   └── common.js           ← frozen v2 script, only the sealed page still links it
├── tools/
│   ├── seal.mjs            ← encrypts a sealed page's contents (see Notes)
│   └── serve.py            ← local preview server: no caching, 404.html for unknown paths, Range
├── assets/
│   ├── favicon.png         ← the tab icon every page links to
│   ├── og*.png             ← link-preview images (1200×630) for Discord, LinkedIn, X
│   ├── fonts/              ← Mofugu (titles) and Estrella (the name on About, letters r i t v k only)
│   └── projects/           ← screens of the projects (the tracker, Sketch Fighter's samples)
├── api/                    ← clipped licence server: handlers (api/clipped) + shared code (api/_lib)
├── workers/clipped-api/    ← runs that server on Cloudflare Workers (see its README)
├── clipped/api.json        ← where the clipped app and pages find the licence server
├── CNAME                   ← GitHub Pages custom domain
└── README.md
```

## Project pages

`/almond`, `/clipped`, `/securelabs`, `/spice`, `/qres` and `/watchparty` are v4 pages: the
name, one line, one button and three short rows, on `css/v4.css` and
`js/v4.js` like the rest of the site. They are written by hand; keep them short.
The pill button is `class="pill" data-pill` (js/v4.js gives it the chrome ring)
and the mark in the frame comes from `LOGOS` in js/v4.js.

Each page is two parts: the main screen (`.pp-lead` holding `.pp-hero`) and
the rest (`.pp-more`: the rows and the footer). Scrolling holds the main
screen still while a soft hill of the page colour rises from the bottom over
it, and the rows come up on the hill (`initTide` in js/v4.js; after a 21st.dev
"scroll gradient reveal"). The hill's shape is two masks js draws per screen
size; its grain matches the silk's. A page without `is-tide` on `<main>`
scrolls plainly.

A frame can show a few screens taking turns instead of a mark: give it
`pp-gal data-gal` and one `figure.pp-gal-i` per picture, main one first
(see valorant/). The pictures live in `assets/projects/`.

`server/` runs on Railway (`ev-production.up.railway.app`) and serves two things:
Watchparty's rooms and the tracker's lookups, which it passes to Henrik's API with
`HENRIK_API_KEY` set on Railway so the key never reaches the browser. If either
stops working, check that the Railway service is up first.

`/watchparty` is the app itself: `js/watchparty.js` and `js/player-web.js` run the
room, so keep their element ids when editing the page.

`/clipped` subpages are v4 too: `buy` is the pricing page, `free` is the page the
app opens for a free day (run by `js/clipped-free.js`), the legal pages keep their
text word for word, and `download/windows` starts the installer.

`/spice/latest.json` is read by the Spice app to offer updates: keep it, and keep its `url` pointing at the GitHub release.
Source repos: <https://github.com/ritviksajeev/spice>, <https://github.com/ritviksajeev/Qres>.

The almond download is `almond/almond-<version>.zip`, built with
`npm run package` in the almond repo. For a new version, drop in the new zip
and update the download link on `almond/index.html`. GitHub Pages can't redirect files, so links to an old zip
stop working once it's removed; share `evzero.org/almond/` rather than the zip.

## Sketch Fighter

## Notes & TODOs

- Look: v4 is Dongle + Mofugu on black or white silk, dashed frames, solid
  chrome pills. Keep copy short and lowercase.
- Buttons: `class="pill" data-pill` is the chrome pill; `data-pill="18"` makes
  a card with 18px corners in the same chrome (the Pro plan). Prices with
  `data-roll` roll their digits in.
- Projects: each one is a card (`li.pj-card`) in `projects/index.html` with
  `data-status` / `data-ver` and a link; discontinued ones add `is-gone`, which
  greys their mark. The marks are `LOGOS` in `js/v4.js` (flat lines in the
  text colour, one iris accent), placed with `data-sticker="<key>"`.
- Scrolling is our own (`initScroll` in `js/v4.js`): the wheel eases, `#`
  links glide, and a thin rail with a pill replaces the browser's scrollbar.
  Project pages scroll inside `.pp` (so the top can fade under the bar).
- Music: the player's songs are in `assets/music/` (128 kbps, evened out to
  the same loudness), listed in `TRACKS` in `js/v4.js` with their exact
  lengths in seconds (the schedule depends on them: update `len` if a file
  changes). The player is a radio: a shuffled order that runs on the clock
  from `ON_AIR`, the same for everyone, so a visitor tunes in mid song,
  fading in. Skips move only that visitor's dial (kept for the visit). It
  fades out while the tab is hidden and back in, live, on return. Fades go
  through a Web Audio gain, the only volume iPhones and iPads let a page set.
- Pages swap in place (`initNav` in `js/v4.js`): a click on a link to another
  v4 page fetches it and swaps the body, keeping the silk and the player, so
  the music never stops (a freshly loaded page may not play sound until it is
  touched, in Safari and on every iPhone and iPad). Back and forward work as
  usual. Pages with scripts of their own besides `tracker.js` (Watchparty,
  clipped free and download) load the normal way. Page code must hook
  window or document with `on(...)` and clean up with `onLeave(...)`, so
  nothing piles up from page to page.
- Reduce Motion doesn't freeze the site (it used to, and many iPads have it
  on): everything still moves, the silk and metal just run slower.
- The silk's palette (OKLab blends of the theme's greys) is worked out once
  into a 256 pixel lookup texture (`silkRamp`), not per pixel per frame, and
  the silk draws fewer pixels by itself if a device can't keep up.
- The player shows in full on the first page of a visit, then folds into a
  small `<` tab (`initFold` in `js/v4.js`; it builds the tab, so the pages'
  player markup is unchanged). Open or folded is remembered for the visit.
- Preview locally with `python tools/serve.py` (port 8765). It sends
  no-cache headers so a normal reload always shows your latest edit, serves
  `404.html` for missing pages like GitHub Pages does, and answers Range
  requests (the radio starts songs in the middle).
- Link previews: every page carries Open Graph / Twitter tags pointing at
  `assets/og.png` (almond, clipped, Spice and Qres have their own). They are
  rendered from `.private/og-v4/og.html` (git-ignored; open it through
  `tools/serve.py` and screenshot at 1200×630 with headless Chrome). The links
  carry `?v=`: bump it when the pictures change, or Discord and friends keep
  showing the old ones.
- CSS/JS links carry a `?v=` cache-buster. After editing a stylesheet or
  script, bump the number on every link to that file so visitors don't get a
  stale cached copy next to new HTML. Keep `v4.js?v=` the same on every page:
  a page with a different one loads the normal way instead of swapping in.
- Sealed pages: a page can ship as just a password gate plus one encrypted
  blob (`<script id="seal">`). Everything behind the gate (markup, styles,
  script) is AES-GCM encrypted with a PBKDF2 key from the password, which is
  never stored anywhere. Edit one by opening it, changing the files, and
  sealing it again:
  `node tools/seal.mjs open <page>/index.html .private/<page>` then
  `node tools/seal.mjs seal .private/<page> <page>/index.html`.
  `.private/` is git-ignored: never commit the opened files.

---

© EvZero. Built from zero.
