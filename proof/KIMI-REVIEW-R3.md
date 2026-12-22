# KIMI REVIEW, ROUND 3 — Kayden Merricks recruiting site, graded against A+

Independent reviewer, different model family. Read-only: no repo file was edited except this report; nothing pushed or deployed. Review date Dec 11, 2026.

Target confirmed: branch `preview/fable-r3-20261211`, `git rev-parse HEAD` = `6319a0f5944eb3a63a482f65c8edfd78fe10054b` (matches the brief). Live preview https://kayden-merricks-r3.vercel.app returns HTTP 200 and its HTML is **byte-identical** to the `dist/index.html` I rebuilt locally from this commit — both sha256 `bcced223d95f7faacf7753c0400cb05ba98325339797200ebe56a9f34041ed85`, matching the brief's expected hash. The two fallbacks are untouched: https://kayden-merricks-r2.vercel.app still serves the round 2 build (round-2 portrait, drawn "SIAA SEMIFINAL" cover label, no cutout) and https://kayden-merricks-site.vercel.app still serves round 1 (old two-sentence hero subline ending "…reach him below.", no portrait).

My own verification, not just the builder's receipts:

- `npm run build` green; `npm test` green (2/2: content/indexing test, filled-fixture isolation test).
- Live site driven with Playwright `channel: 'chrome'` on this Mac (results receipt: my own run, summarized per item below; screenshots in `/tmp/kimi-r3/`): CLS sampling on 4 fresh loads per width at 320/390/768/1440 (one including a full wheel-through), geometry and tap-target sweeps at all four widths, a click on each of the three facades at 390 and 1440 confirming in-page playback past 1 second, a reduced-motion run, a no-JS run, axe-core at 320/390/1440, and console-error watches scoped to the page's own origin.
- Live asset checks: `/share.png` 200, sha256 identical to `../r3/pack/assets/out/share/share.png` (`7657d5e2…`) and measured 1200x630; `/apple-touch-icon.png` 200, identical to the pack's (`401758f3…`), 180x180; `/favicon.ico` 200, identical to the pack's (`2eccfb43…`); `/robots.txt` 200 `Disallow: /`; live response header `x-robots-tag: noindex, nofollow`.
- I looked at the builder's screenshots in `proof/r3/` myself, including all four 768 sets (top, full, hover, players, nav, story, reduced, no-js).

## Blockers

None. Zero blockers found.

## Blake's top three

**1. All three films play on the page in real in-page players (youtube-nocookie), in order, with the stat line under each. — PASS**
- Live: clicking each facade swapped in `https://www.youtube-nocookie.com/embed/{id}?autoplay=1…` **in place** on the first attempt at both widths (`inPlace: true`; facade replaced by exactly one iframe; DOM order RPVhdQdtr04 → rcKLuWCB5bg → ky1AOuuzQ_c). Every clock advanced past 1 s (playedSeconds 1.08 / 1.82 / 1.74 at 390; 1.63 / 1.25 / 1.44 at 1440; YouTube needed 23–36 s of spinner in headless Chrome, within the expected window). My own frame captures confirm real game footage mid-play (Buchholz at 0:01/1:46:04 with pause control showing).
- Stat line under each: "Kayden scored 31 points." / "Kayden had 14 points, 5 assists and 3 steals (MaxPreps)." / "Kayden had 18 points and 3 steals (MaxPreps)." — `src/components/Film.astro:49`, visible in every player shot.
- Open player fully on screen at both widths: 390x219 at phone, 1074x604 at desktop, each card title-to-stat-line inside the viewport (`fullyOnScreen: true` all six).

**2. Nothing looks unfinished. — PASS**
No placeholders, no "[TO SUPPLY]" (grepped the built HTML), no empty blocks, no duplicate cards, no washed-out images (computed `filter: none` on the hero cutout and all three covers), no dead space reading as missing content. Empty-data sections (Highlights, Schedule, About, Photos, Season Averages, Measurables, Character, parent/coach rows) are absent from the HTML, not just hidden — confirmed in the DOM and proven reversible by the filled-fixture test. The three custom ECHO covers render full color at their native 16:9 with heads intact (390-top.png, 1440-full.png, 768-full.png). Academics reads as a designed block (4.2 card, school name) and Contact is complete with the court motif behind it (390-story-contact.png).

**3. Every number traces to the spec or a named source, and the page passes at phone width. — PASS**
- 5'11", PG, Class of 2027, PKY, Gainesville FL, 4.2 GPA, 2025 SIAA State Champ & Tournament MVP — spec.txt:103-106, 240-246.
- 31 (spec.txt:125-126; tile caption "SIAA semifinal · Kayden Merricks Website Spec, p. 3"), 62-52 (4-0) and 14/5/3 (spec.txt:127-129, attributed MaxPreps), 62-42 (6-1) and 18/3 (spec.txt:130-132, attributed MaxPreps), trend 14.0 vs 12.7 (spec.txt:131-132, COPY.md:99, SOURCE-MAP.md:31 — shown exactly once, with the spec citation). Records phrased exactly as the spec gives them.
- Phone width: my live measurements — horizontal overflow 0 at 320, 390, 768 and 1440; axe 0 violations at 320, 390 and 1440; tap-target sweep found zero targets under 44px at any width (skip link excluded, correct); 320-top.png and 390-top.png hold.

## Donald's five fixes

1. **No duplicate semifinal — PASS.** The hero carries the cutout portrait (`src/pages/index.astro:136-144`); the semifinal appears exactly once, as film card 1 (1440-full.png). Only one `#film article h3` set of three; the hero duplicate and its poster alt are gone from the HTML.
2. **Stats not repeating film lines — PASS.** Stats holds the designed honors block (single honor, `index.astro:178-182`), three points tiles with source captions (31 / 14 / 18, `index.astro:183-189`), and the trend once. The three game lines stay only under their film cards. No tile duplicates the trend figure.
3. **Hero Contact button → mailto labeled "Email Kayden" — PASS.** Live: `.hero-actions` link text "Email Kayden", `href="mailto:Kayden03lee@icloud.com"` (my CONTACT receipt); nav Contact stays `#contact` and visible at every width.
4. **Hero subline exact — PASS.** Rendered HTML contains exactly `Kayden Merricks plays varsity basketball at P.K. Yonge Developmental Research School.` (site.json:17, asserted by `scripts/content.test.mjs`; visible in 390-top.png).
5. **First film card and "Kayden scored 31 points." in the first screen at 390x844 — PASS.** My live measurement at 390x844: first film card top y=544.3, scoring-line bottom y=822.1 < 844 (visible in 390-top.png). At 320x568 the scoring-line bottom is y=782.2, below that shorter fold — same honest caveat as round 2; Watch Film ends at y=487.8, on the first screen, and the spec's own done-line only requires it at phone width generally, which 390 satisfies.

## Websites desk W1–W10

- **W1 — PASS.** All three films are real in-page youtube-nocookie players (live-verified above, six of six). Facades remain real anchors to YouTube (`target="_blank" rel="noopener"`) for the no-JS path — my no-JS run shows 0 iframes and all three `youtu.be` hrefs working — plus the small "Watch on YouTube" link under each card (Film.astro:52-54).
- **W2 — PASS.** Duplicate removed; hero carries the portrait; the grid carries the three films in order (1440-full.png, 768-full.png).
- **W3 — PASS.** The honors block holds only "2025 SIAA State Champ & Tournament MVP" (1440-nav.png); repeated game descriptions were removed in round 2 and stay removed.
- **W4 — PASS.** Stats tiles use only traced figures (31, 14, 18 PTS; 4.2 GPA in Academics), each with its source caption. Nothing invented.
- **W5 — PASS.** Trend kept once under the tiles with "(Kayden Merricks Website Spec, p. 3)"; traced to spec.txt:131-132 and COPY.md:99.
- **W6 — PASS.** Hero paragraph ends on "…Research School." (single approved sentence; the round-2 cut was Donald-approved).
- **W7 — PASS.** The address itself renders as a large tappable mailto beside the gold button: my live measurement 207x44px at 16px font (`index.astro:267`), plus "Copy email" with "Email copied" feedback (390-story-contact.png).
- **W8 — PASS.** Nav shows Film | Stats | Academics | Contact — exactly the visible sections, Contact last and visible at all four widths (my navLinks arrays; `contactRight ≤ width` in the builder's browser.json, visually confirmed in 1440-nav.png).
- **W9 — PASS.** Motion never delays, hides or covers a player: players mount only on click; film cards, covers and play buttons have no entrance animation (scripts.ts:122-127 comment and code — the `.film-card` set is never touched by `reveals()`); while a card plays, tilt and light are disabled (scripts.ts:309-310) and the builder's hit-test asserts the play button stays the top element under the pointer. In my player shots the playing iframe and its stat line sit unobstructed.
- **W10 — PASS.** Phone tests at 390 and 320 repeated independently by me on the live URL (geometry, overflow, tap targets, CLS, playback, axe above).

## ECHO asset pack wiring

- **Portrait cutout in hero — PASS.** `index.astro:140-142`: the transparent Columbia cutout via `astro:assets` (WebP 240–1200w + PNG fallback), eager, `fetchpriority="high"`, explicit dimensions. Computed `filter: none` (no desaturation). Head, ball and jersey fully visible at 390, 768 and 1440 (screenshots). No jersey number in any text: my grep of the built HTML for `#3`, `No. 3`, `number 3` finds only `&#39;` entity false-positives and CSS colors; alt text is number-free ("Kayden Merricks in his Blue Wave jersey holding a basketball" — "Blue Wave" is the lettering visible on the jersey in the supplied photos, per ECHO's handoff, and appears only in alt text).
- **Three custom covers full color on the three cards — PASS.** `cover-siaa-semifinal`, `cover-vs-columbia-tigers`, `cover-at-buchholz-bobcats` wired in site.json:24-26, rendered at 16:9 with `filter: none` on all three (computed). No crop through his head (390-hover.png, 768-full.png).
- **Gold play buttons — PASS.** Computed background `rgb(242, 206, 119)` on all three at rest (my live check), not only on hover.
- **share.png 1200x630 wired to og:image and twitter:image — PASS.** Live file is byte-identical to `../r3/pack/assets/out/share/share.png` (sha256 match) and measures 1200x630; `og:image`, `twitter:image`, `og:image:width/height` 1200/630, and `og:url` all present in the live HTML; `og:image:alt` is number-free ("Kayden Merricks").
- **apple-touch-icon 180x180 — PASS.** 180x180, byte-identical to the pack, linked at `index.astro:89`, live 200.
- **favicon.ico — PASS.** Byte-identical to the pack, live 200; `favicon.svg` kept.
- **No hero video — PASS.** Zero `<video>` elements in the built HTML and zero in the live DOM (asserted at every width).

## Kimi R2 polish items

- **CLS 0 at 320, 390, 768 and 1440 — PASS.** My own live measurements, 4 fresh loads per width (3 plain + 1 with a full wheel-through and font settling): 0.0 in every sample at every width — 16 loads, all exactly 0. The round-2 0.008 sample does not reproduce. Fix is visible in source: four metric-matched local fallback faces with `size-adjust`/`ascent-override`/`descent-override`/`line-gap-override` (site.css:5-20) plus preloads for all three webfonts (`index.astro:90-92`).
- **Unused `.featured` CSS removed — PASS.** No `featured` selector or property remains in `src/styles/`, `Film.astro`, or the built CSS; the only "featured" left is the schedule's `scheduleFeatured` label used by the fixture test. `Film.astro` has no featured/posterOverride props, and the old typographic-cover markup, old YouTube thumbnails and the retired scripts are gone from the repo.

## Motion

Unique, fun, interactive, high level for college coaches — and never in the way of film: **lifts Motion from A- to A+.**

- Choreographed hero entrance (line-by-line masked name reveal, sequenced lift-in of profile, achievement, intro, vitals, buttons, cutout step-in, glow bloom, court arc) runs in about a second and is plain CSS that works without JavaScript — my live check caught 19 animations running mid-entrance.
- Scroll storytelling: hero cutout/court parallax drift, film-strip perforations advancing through the film section, the half-court line and center circle drawing across the film→stats boundary (visible mid-draw in 1440-story-halfcourt.png), and the basket-end court painted in behind Contact (390-story-contact.png).
- Interactive film cards: pointer tilt with a moving gold light, cover drift, magnetic play button; tap-light from the touch point; one ring as each card arrives; playing cards go flat (scripts.ts:280-323). The play button stays the top hit target while the card tilts (asserted in browser.mjs).
- Scoreboard odometer numerals (31, 14, 18, 4.2) roll digit by digit with the real value kept in an sr-only span — my live check: 4 odometers, strips mid-transform, sr text `['31','14','18','4.2']`.
- Springy press states, magnetic gold buttons and nav Contact, sheen sweeps, sliding gold active-section indicator (1440-nav.png shows it under Stats).
- **Safety verified live:** everything is transform/opacity/clip/scale (scripts.ts:122-127); reduced-motion run: 0 running animations, 0 hidden elements, 0 inline styles, no odometers, numerals shown as plain text, `scroll-behavior: auto`; no-JS run: every word, numeral and film link visible, 0 iframes, 0 overflow. Motion never touches a player (W9 above).

## Standing rules

- **Facts only from the spec — PASS.** Full trace in Blake's #3; no traits, quotes, measurables, weight, wingspan or jersey numbers added; no teammate names (test-forbidden). The one new wording surface, alt text, uses only what the supplied photos show.
- **Family-owed content hidden — PASS.** About, Character, coach quote, jersey numbers, highlight reel, parent/coach contacts, season stats, photos: all absent from the HTML, nav links removed, fixture test proves they reappear when filled (`content.test.mjs`, green).
- **noindex via meta + robots.txt + X-Robots-Tag header — PASS.** All three confirmed live (meta in HTML, `robots.txt` Disallow /, live header `noindex, nofollow` from vercel.json).
- **Exact meta title and description — PASS.** Title "Kayden Merricks | 5'11" PG, Class of 2027 | PKY Basketball" (58 chars) and the 151-char description match COPY.md exactly in the live HTML.
- **No phone numbers or addresses — PASS.** No `tel:` links anywhere in the built HTML; no street address; "Gainesville, FL" only.
- **No autoplay with sound — PASS.** Zero iframes on load at every width (my measurement); iframes mount only on user click.
- **Zero iframes before a tap — PASS.** 0 at all four widths live; HTML ships no iframes.
- **Tap targets >= 44px — PASS.** My live sweep at all four widths found zero sub-44px visible targets (skip link excluded, expands on focus).
- **No horizontal overflow — PASS.** 0 at 320, 390, 768, 1440 on the live URL (mine) and in the builder's browser.json.
- **Zero console errors from the page's own origin — PASS.** My live watches at 390/320/1440/768 plus all six player runs recorded no own-origin console errors and no pageerrors; the builder's harness additionally asserts the page itself makes no third-party requests.
- **Mobile Lighthouse performance >= 90 — PASS.** Builder's local mobile run: Performance 100, Accessibility 100, Best Practices 100, FCP 0.75 s, LCP 1.28 s, TBT 0, CLS 0, 231 KiB (proof/r3/lighthouse-local-mobile.json, confirmed values myself). Cold-start runs on this loaded Mac score 90 — machine noise documented in BUILD-REPORT-R3.md (7.9–8.9 s first-navigation delay reproduced outside Lighthouse while the server answered in 2 ms); even the worst case meets the bar.
- **Content visible without JS — PASS.** Live no-JS run above.

## Copy reconciliation

I extracted the full visible text of the live R3 page and diffed it line by line against the live R2 page (76 vs 75 text lines). **Exactly one difference**: the removed drawn "SIAA SEMIFINAL" label on film card 1 — now part of ECHO's approved cover image instead. This is precisely what proof/COPY-CHANGES-R3.md lists (row 3), along with the two non-visible alt-text swaps (ECHO's number-free wording) and the removal of two never-visible `site.json` fields. Comparing the remaining visible text against COPY.md, every sentence matches the round-2-approved wording: name line, achievement line, intro sentence, film titles, result lines, stat lines, trend, honors, academics, full contact block, footer, meta title and description. Lettering inside ECHO's approved images repeats only text already on the page. **No unapproved copy change found.**

## Grades against A+

| Lens | Grade | Evidence |
|---|---|---|
| UI and visual polish | A+ | Cutout-led hero on a drawn court with glow, three custom full-color covers, designed honors block, odometer stat tiles, court motif carried through stats and contact; one navy palette with the single gold accent; nothing unfinished in any screenshot at 320/390/768/1440. |
| Motion | A+ | Choreographed hero entrance, scroll storytelling (parallax, film strip, half-court draw, contact court), interactive tilt/spotlight/magnetic film cards, odometer numerals, sliding indicator — all transform/opacity/clip, reduced-motion-clean (0 animations, 0 hidden live), no-JS-complete, and never touching a player. The R2 A- gap (no scroll storytelling) is closed. |
| UX and flow | A+ | One tap to email from the hero, one tap to the first film on the first phone screen, in-page players with keyboard focus and full-card on-screen sizing, copy-email with live feedback, active-section nav, Contact always visible. |
| First five seconds | A+ | At 390x844 the first screen holds his face, name, profile line, achievement chip, subline, vitals, both actions — and the first film card with "Kayden scored 31 points." (line bottom y=822.1 of 844, my live measurement; 390-top.png). |
| Trust | A | Every number sourced and attributed on the page (MaxPreps named on the two game lines/tiles, spec cited for the semifinal and trend). Held back only by the still-pending Donald ruling on "last season" vs the 2026 YouTube title and the family-owed coach/parent contacts. |
| Mobile | A+ | 61px one-row header with pinned Contact, one-row vitals, first film in the opening view at 390, zero overflow at 320/390/768/1440 (my live check), zero sub-44px targets, 320px layout holds. |
| Speed and accessibility | A+ | Lighthouse mobile 100/100/100 with LCP 1.28 s, TBT 0, CLS 0; my own CLS 0 across 16 live loads at four widths; axe 0 violations at 320/390/1440 (mine, live); reduced-motion and no-JS both verified live. |
| SEO and sharing | A | Exact title/description, one H1, JSON-LD Person + SportsTeam parses, og:url, byte-verified 1200x630 share card, 180x180 touch icon, favicon fallback. noindex is intentional for preview; spec's action-photo share image awaits family photos. |
| Copy | A+ | Single documented visible difference vs round 2 (drawn cover label → image), zero unapproved changes against COPY.md. |
| Facts | A+ | Full trace to spec.txt/COPY.md with sources named on the page; nothing invented, nothing rounded, no placeholder facts. |

## Ranked fix list to reach A+

The bar (zero blockers, no FAIL, no visible unfinished element) is met. Nothing is strictly required now. In priority order:

**Fix now (cheap polish)**
1. Nothing blocking. Optional: run one live-URL Lighthouse after the next deploy to retire the cold-start caveat in BUILD-REPORT-R3.md (the local 90 is machine noise; the warm local run is 100).
2. When a second suitable frame exists, differentiate the Columbia/Buchholz cover crops from the hero cutout so the same media-day portrait does not appear four times.

**Blocked on family content (largest remaining gaps, in impact order)**
1. Highlight reel (2-4 min) for the hero/Highlights slot — the last piece of the spec's "film first" hero.
2. Original photos: action shot (also upgrades the share image), uniform headshot, 8-12 gallery photos — retires the media-day-graphic placeholder note.
3. Donald's ruling on the semifinal season label ("last season" per spec/COPY vs the "2026 SIAA Semi Finals" YouTube title) — still parked, correctly unedited.
4. Jersey number/color per film ("find Kayden" help) and family confirmation of the number before it ever enters text, per ECHO's section 0.
5. Season averages (current + prior) with the MaxPreps source link, and the current schedule with big games marked.
6. About in Kayden's own words, character items, and one permitted coach quote — the "even better kid" half is currently carried by the 4.2 GPA alone.
7. Verified measurables and publishable parent/PKY coach contacts; PKY school colors confirmation; the real domain (kaydenmerricks.com), which also lifts the preview noindex.

GRADE: A+
