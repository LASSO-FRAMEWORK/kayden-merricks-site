# Build report, round 3 (Fable 5.2)

Branch `preview/fable-r3-20261211`, built on round 2 at `2eed50a`. Not pushed, not deployed. All receipts below were measured on the final build on Dec 11, 2026 against the local preview (`astro preview`, port 4321).

## Result

- `npm run build` green. `npm test` green, 2 of 2 (facts, placeholder and indexing test; filled-fixture test). Neither test was weakened.
- `scripts/browser.mjs` exits 0 at 320, 390, 768 and 1440. `scripts/cls.mjs` exits 0.
- All three films play in place on youtube-nocookie, in order, at every width: 12 of 12 played on the first attempt.
- CLS is 0 at every width, in every pass.
- Mobile Lighthouse: Performance 100, Accessibility 100, Best Practices 100, CLS 0 (see the Lighthouse note; cold-start runs on this Mac score 90).
- No visible copy changed. See `COPY-CHANGES-R3.md`.

## What changed

1. **Hero.** ECHO's transparent cutout replaces the round 2 placeholder portrait. On phones it sits beside the name as a bust that fades out above the profile line; from 800px it stands full height on a court baseline. Behind it: a soft gold glow and a drawn three-point arc. No `<video>` anywhere.
2. **Film covers.** The three custom covers, full color, no filter, shown at their own 16:9 so nothing is cropped. Gold play buttons kept.
3. **Share image and icons.** ECHO's files, byte for byte.
4. **CLS fix (Kimi polish 1).** The late web-font swap could re-wrap text at 320px. Fix: metric-matched local fallback faces (`size-adjust`, `ascent-override`, `descent-override`) for Barlow Condensed (one tuned for uppercase and numerals, one for mixed case) and Inter (regular and bold), plus a preload for the 700 weight the profile line uses.
5. **Unused code removed (Kimi polish 2).** The `.featured` CSS, the `featured` and `posterOverride` props, the typographic cover markup, the old YouTube thumbnails, `scripts/share-image.mjs`, and `scripts/playback.mjs` (its check now lives in `browser.mjs`). The only `featured` left is the schedule's "Featured game" flag, which the fixture test uses.
6. **Motion.** Listed below.
7. **Finishing pass in this session.** The first film cover gets `fetchpriority="high"` (it is the largest image on a phone's first screen). An open desktop player is slightly smaller (1074x604 at 1440x900, was 1111x625) so the whole card, title to stat line, fits on screen for all three films.

## Assets used

| ECHO file (`r3/pack/assets/out/`) | Where it went | Used for |
|---|---|---|
| `hero/kayden-cutout-columbia-1200.png` | `src/assets/hero/` | Hero. Astro builds WebP at 240 to 1200w with PNG fallback; `loading="eager"`, `fetchpriority="high"`, width and height set. A 1x phone downloads a 23 KB file. |
| `covers/cover-siaa-semifinal.jpg` | `src/assets/film/` | Film card 1 |
| `covers/cover-vs-columbia-tigers.jpg` | `src/assets/film/` | Film card 2 |
| `covers/cover-at-buchholz-bobcats.jpg` | `src/assets/film/` | Film card 3. Each cover is built to WebP at 400, 640, 960 and 1280w. |
| `share/share.png` (1200x630) | `public/share.png` | `og:image`, `twitter:image` |
| `icons/apple-touch-icon.png` (180x180) | `public/apple-touch-icon.png` | iOS home screen icon |
| `icons/favicon.ico` | `public/favicon.ico` | Fallback favicon (`favicon.svg` kept) |

Not used: the pre-composited hero portraits, the Buchholz cutouts, the pack's own `.webp` copies (Astro makes its own from the masters), and the hero video (not shipped, per WRANGLER).

Two IMPLEMENT.md suggestions were handled differently. Section 9's five stat tiles: the page keeps round 2's three points tiles, the GPA card and the single trend sentence, because Donald ruled in round 2 that the trend appears once; a "14.0 PPG" tile would repeat it. Section 8's phone label sizes: labels are 13px (ECHO asked for about 12.5 to 13.1px).

## CLS per width

`scripts/cls.mjs`, 5 fresh loads per width per pass, 60 loads total. Receipt: `r3/cls.json`.

| Pass | 320 | 390 | 768 | 1440 |
|---|---|---|---|---|
| Normal load | 0 0 0 0 0 | 0 0 0 0 0 | 0 0 0 0 0 | 0 0 0 0 0 |
| Load, then wheel through the whole page | 0 0 0 0 0 | 0 0 0 0 0 | 0 0 0 0 0 | 0 0 0 0 0 |
| Web fonts held back 900 ms | 0 0 0 0 0 | 0 0 0 0 0 | 0 0 0 0 0 | 0 0 0 0 0 |

`browser.mjs` also records CLS 0 at each width after a full read-through.

## Motion

Everything is transform, opacity, scale or clip-path. Nothing reflows and nothing takes over scrolling. Film cards, covers and play buttons have no entrance, so they are never hidden, delayed or covered.

| Motion | What it does |
|---|---|
| Hero entrance | The name rises line by line from behind a clip. Profile line, achievement, intro, vitals, buttons and socials lift in sequence. The cutout steps in, the glow blooms, the court arc paints upward. Plain CSS, done in about a second, runs without JavaScript. |
| Hero depth | On scroll the cutout sinks slightly while the court lines climb. With a mouse they drift in opposite directions. |
| Film strip | A row of perforations along the top of Full Game Film advances as you scroll. |
| Half court | Crossing from film into Stats, a gold half-court line draws out from the middle and the center circle opens. |
| Contact court | The basket end of the floor is painted in behind the contact block as you arrive. |
| Section titles and blocks | Titles wipe up word by word. Blocks lift in, groups one after another. |
| Awards | The honors block wipes open, then one glint crosses it. |
| Scoreboard numerals | 31, 14, 18 and 4.2 roll into place like a scoreboard while their rules draw. The real value stays in the page for screen readers. |
| Film cards | With a mouse: the card tilts toward the pointer under a moving gold light, the cover drifts, the play button leans toward the cursor. On tap: light spreads from the touch point and the play button gives. Each play button sends out one ring as its card arrives. A playing card goes flat with a gold outline. |
| Buttons and nav | Springy press on every button. Gold buttons and nav Contact pull toward the cursor and a sheen sweeps on hover. The gold nav underline slides to the current section. |

**Reduced motion** (`prefers-reduced-motion: reduce`): none of it runs. Measured at all four widths: 0 running animations, 0 inline styles added, 0 hidden elements, scroll behavior `auto`, numerals shown as plain text. Changing the setting while the page is open removes it live.

**No JavaScript:** every word, numeral and film link is visible (0 hidden elements, 0 iframes, 0 overflow at all four widths). Each film link opens YouTube.

## Browser checks

Receipt: `r3/browser.json`. Chrome via Playwright (`channel: 'chrome'`).

| | 320x568 | 390x844 | 768x1024 | 1440x900 |
|---|---|---|---|---|
| Horizontal overflow | 0 | 0 | 0 | 0 |
| Watch Film button bottom (y) | 487.8 | 488.3 | 549.5 | 675.6 |
| 4.2 GPA bottom (y) | 422.8 | 423.3 | 484.5 | 593.6 |
| Tap targets under 44px | 0 | 0 | 0 | 0 |
| Console errors | 0 | 0 | 0 | 0 |
| Iframes before a tap | 0 | 0 | 0 | 0 |
| Films that played (attempts each) | 3 of 3 (1, 1, 1) | 3 of 3 (1, 1, 1) | 3 of 3 (1, 1, 1) | 3 of 3 (1, 1, 1) |
| Open player fully on screen | yes | yes | yes | yes |

Name, profile line, achievement line, 4.2 GPA and Watch Film are on the first screen at 320x568 and 390x844. At 390x844 the first film and "Kayden scored 31 points." are also on the first screen (line bottom y=822.1). Axe: 0 violations at 390 and 1440. Sticky nav: Contact last and visible at every width. A tap mounts the player in 43 to 118 ms. The play button stays the top element under the pointer while its card tilts.

Screenshots in `r3/`, per width: `top`, `full`, `hover`, `player-1` to `player-3` (real frames of each game playing), `nav`, `story-halfcourt`, `story-contact`, `reduced-top`, `reduced-full`, `nojs-top`, `nojs-full`.

### Changes to the test harness this session

The previous run died while fighting the playback check. Cause and fix, so a reviewer can judge that nothing was loosened:

- **Why it failed.** In headless Chrome on this Mac, YouTube's player sits on its spinner for 24 to 42 seconds before the first frame. The check watched for only 24 seconds per attempt. It now watches for 45 seconds, the window round 2 used, with up to three fresh attempts. The bar is unchanged: the video clock must pass 1 second. Each row records `attempts` and `waitedSeconds`. I did not check whether a normal, visible browser or a real phone sees the same wait.
- **Console errors.** YouTube's frame logged a failed request to one of its own image hosts, which the old host list did not cover. The check now counts every console error from the page's own origin and ignores other origins. In exchange it adds a new assertion: the page itself may not request anything from another host. Only the player frame may, after a tap.
- The test browser runs with QUIC off. It did not remove the stall.

## Lighthouse (mobile, local)

- `r3/lighthouse-local-mobile.json`: **Performance 100, Accessibility 100, Best Practices 100, SEO 66.** FCP 0.8 s, LCP 1.3 s, TBT 0 ms, CLS 0, Speed Index 0.8 s, page weight 231 KiB. SEO is 66 only because the preview is deliberately `noindex`.
- That run used an already-open Chrome. Three such runs scored 99, 99 and 100.
- `r3/lighthouse-local-mobile-coldstart.json`: **Performance 90**, same LCP 1.3 s, TBT 0, CLS 0, but Speed Index 24 s. Seven cold-start runs all scored 90. The reason is the machine, not the page: a freshly launched Chrome here waits 8 to 17 seconds before it sends its first request (the Mac was at load average 10 to 11 from other apps), and Lighthouse counts that wait in Speed Index. Reproduced outside Lighthouse: the first navigation in a new Chrome took 7.9 to 8.9 s before the request left; the next two took 36 and 43 ms. The server answered curl in 2 ms throughout.
- Expect a cold local run on this Mac to show about 90 until the machine is quieter. A live-URL Lighthouse run after deploy is the number to trust.

## Hard rules, checked on the final build

- Films in order `RPVhdQdtr04`, `rcKLuWCB5bg`, `ky1AOuuzQ_c` on `www.youtube-nocookie.com`, stat line under each, zero iframes and zero `<video>` in the built HTML.
- No jersey number in text: a search of the built HTML and source for `#3`, `No. 3` and `number 3` finds nothing. (The only `#3` strings are the CSS color `#354863` and the HTML apostrophe code `&#39;`.) The number is visible on the jersey inside the photos.
- `noindex` intact in all three places: `<meta name="robots" content="noindex, nofollow">`, `robots.txt` `Disallow: /`, `X-Robots-Tag: noindex, nofollow` in `vercel.json`.
- Three covers, `share.png`, `apple-touch-icon.png`, `favicon.ico` and `favicon.svg` are wired.
- Hero name line, achievement line, contact block, "Email Kayden" mailto and "last season" label unchanged. Family-owed content still hidden. All copy still lives in `src/content/site.json`.
- No new packages, fonts or services. Motion uses the `motion` package that was already installed.

## Not done here

- Not pushed or deployed. WRANGLER owns both.
- `proof/UNDO.md` and `proof/KIMI-REVIEW-R2.md` were in the folder untracked when this session started and are left untracked.
