# KIMI REVIEW, ROUND 2 — Kayden Merricks recruiting site, graded against A+

Independent reviewer, different model family. Read-only: no repo file was edited, nothing pushed or deployed. Review date Dec 10, 2026.

Target confirmed: branch `preview/astra-r2-20261210`, `git rev-parse HEAD` = `2eed50a16a605ea6c346336373c8b0c466130eaf` (matches the brief's 2eed50a). Live preview https://kayden-merricks-r2.vercel.app returns HTTP 200 (no Vercel Authentication wall on this deployment) and its HTML is **byte-identical** to the `dist/index.html` I rebuilt locally from this commit (`diff` empty). The fallback https://kayden-merricks-site.vercel.app still serves the round-1 build (old two-sentence hero subline, no portrait, one nocookie embed) — unchanged.

My own verification, not just the builder's receipts:
- `npm run build` green; `npm test` green (2/2: preview content/indexing test, filled-fixture isolation test).
- Live site driven with Playwright `channel: 'chrome'` (this Mac): geometry at 320×568 and 390×844, CLS sampling, tap-target sweep, axe-core, a click on each of the three film facades confirming the iframe swaps in place, a reduced-motion run, and a no-JS run. Results quoted per item below.
- Live asset checks: `/share.png` 200 (567,973 B), `/apple-touch-icon.png` 200, `/favicon.ico` 200, `/robots.txt` 200 with `Disallow: /`; response header `x-robots-tag: noindex, nofollow` confirmed on the live HTML.
- I looked at every screenshot in `proof/r2/` myself, including both 768 shots.

## Blockers

None. Zero blockers found.

## Blake's top three

**1. All three films play on the page in real in-page players (youtube-nocookie), in order, with the stat line under each. — PASS**
- Live check: clicking each facade swapped in `https://www.youtube-nocookie.com/embed/{id}?autoplay=1…` **in place** (`inPlace: true` for all three; facade anchor removed from DOM, iframe focused). Order in the DOM is RPVhdQdtr04 → rcKLuWCB5bg → ky1AOuuzQ_c, asserted by `scripts/content.test.mjs:51-52` and confirmed in the rendered HTML.
- Stat line under each: "Kayden scored 31 points." / "Kayden had 14 points, 5 assists and 3 steals (MaxPreps)." / "Kayden had 18 points and 3 steals (MaxPreps)." — `src/components/Film.astro:51`, visible in 390-top.png and 1440-hover.png.
- Actual playback evidence: `proof/r2/media-verification.json` (all three games' clocks advanced past 1.5 s at 390px; semifinal also at 1440px) and the moving-frame shots 390-playing-1/2/3.png, 1440-playing-1.png. I saw real game footage mid-play in 390-playing-2.png (Columbia, 0:01/1:14:56, pause button showing).

**2. Nothing looks unfinished. — PASS**
No placeholders, no "[TO SUPPLY]", no empty blocks, no duplicate cards, no soft or washed-out images, no dead space reading as missing content. Specifics: the empty-data sections (Highlights, Schedule, About, Photos, Season Averages, Measurables, Character, parent/coach rows) are absent from the HTML, not just visually hidden (test at `scripts/content.test.mjs:39-40`). The old blurry "THE ROCK VS PONCIANA CHRISTIAN" title card is gone from the page entirely — the semifinal carries a designed typographic "SIAA SEMIFINAL" cover (src/content/site.json:26, `.cover` at src/styles/site.css:280), and that graphic only appears as video content after a coach presses play (1440-player.png), which is the footage itself, not a page defect. Academics is lean but reads as a designed editorial block (large 4.2 card, school name), confirmed in 1440-copy.png and 768-full.png.

**3. Every number traces to the spec or a named source, and the page passes at phone width. — PASS**
- 5'11", PG, Class of 2027, PKY, Gainesville FL, 4.2 GPA, 2025 SIAA State Champ & Tournament MVP — spec.txt:103-106, 240-246.
- 31 (spec.txt:125-126; tile caption cites "Kayden Merricks Website Spec, p. 3"), 62-52 (4-0) and 14/5/3 (spec.txt:127-129, attributed MaxPreps), 62-42 (6-1) and 18/3 (spec.txt:130-132, attributed MaxPreps), trend 14.0 vs 12.7 (spec.txt:131-132, COPY.md:99, SOURCE-MAP.md:31; shown once with its source parenthetical). Records "(4-0)"/"(6-1)" are phrased exactly as the spec gives them.
- Phone width: zero horizontal overflow at 320 and 390 on the live site (my measurement: `overflow: 0` both), axe zero violations at both widths, and the layout holds in 320-top.png and 390-top.png.

## Donald's live-grade fixes

1. **No duplicate semifinal card — PASS.** The hero is now the portrait (`src/pages/index.astro:134`); the semifinal appears exactly once, as film card 1 (1440-full.png). The hero film slot, its "Kayden scored 31 points." duplicate and its poster alt are gone from the HTML.
2. **Stats no longer repeats the three game lines — PASS.** Stats now shows the designed "Awards and Honors" block (single honor, `index.astro:166-169`) plus three number tiles (31 / 14 / 18 PTS) with source captions, plus the trend once. Hudl kept as the "Hudl profile, film and stats" link in the Stats header (`index.astro:163`). The 14.0 PPG trend is kept and sourced (spec.txt:131-132, COPY.md:99), shown exactly once in the HTML (test `content.test.mjs:53`).
3. **Hero Contact button → mailto labeled "Email Kayden"; nav Contact stays #contact — PASS.** `index.astro:128` (`href={mailto:…}` + `{t.emailButton}` = "Email Kayden") and `index.astro:109` (nav `#contact`). Verified in the live HTML and 390-top.png.
4. **Hero subline exact — PASS.** Rendered HTML contains exactly `<p class="hero-intro">Kayden Merricks plays varsity basketball at P.K. Yonge Developmental Research School.</p>` (also asserted at `content.test.mjs:50`). The second sentence is cut per Donald's fix 7 and listed in COPY-CHANGES-R2.md.
5. **Mobile vitals in one row; first film card with "Kayden scored 31 points." inside the first screen at 390×844 — PASS.** My live measurement at 390×844: vitals one row (matches `browser.json` vitalRows: 1), first film card top y=537.5, scoring-line bottom y=815.3 < 844. Visible in 390-top.png. At 320×568 the scoring-line bottom is y=773.6 — below that shorter fold, which the build report states openly; at 320 the Watch Film button ends at y=479, on the first screen.

## Websites desk W1–W10

- **W1 — PASS.** All three films are real in-page youtube-nocookie players (live-verified above). Facades remain real anchors to YouTube (`target="_blank" rel="noopener"`) as the no-JS/fallback path — my no-JS run shows 0 iframes and all three `youtu.be` hrefs working — and the small "Watch on YouTube" text link sits under each card (Film.astro:56-58).
- **W2 — PASS.** Duplicate removed; hero carries the portrait; the grid carries the three films in order (1440-full.png).
- **W3 — PASS.** Awards is a designed dark honors block holding only "2025 SIAA State Champ & Tournament MVP" (1440-full.png, `index.astro:166-169`); repeated game descriptions removed and listed in COPY-CHANGES-R2.md.
- **W4 — PASS.** Stats is number tiles using only traced figures (31, 14, 18 PTS + 4.2 GPA in Academics), each tile with a source caption ("SIAA semifinal · Kayden Merricks Website Spec, p. 3", "vs Columbia · MaxPreps", "at Buchholz · MaxPreps"). Nothing invented.
- **W5 — PASS.** Trend kept once under Stats with "(Kayden Merricks Website Spec, p. 3)"; the keep and the source are listed in COPY-CHANGES-R2.md (Donald addendum D2).
- **W6 — PASS.** The hero paragraph ends on "…Research School."; the cut is listed in COPY-CHANGES-R2.md (Donald approved the removal).
- **W7 — PASS.** The address itself renders as a large tappable mailto next to the gold Email Kayden button (`index.astro:252,254`), plus a "Copy email" button whose "Email copied" feedback is captured in 1440-copy.png and 390-copy.png.
- **W8 — PASS.** Nav shows Film | Stats | Academics | Contact — exactly the visible sections, Contact last and pinned (visible at every width in the screenshots; live at 320 and 390).
- **W9 — PASS.** Motion never delays or covers a player: players mount only on click, and entrance animations are transform/opacity/clip-path on non-player elements (`src/scripts.ts:119-171`). In 390-player.png the playing iframe and its scoring line sit unobstructed.
- **W10 — PASS.** Phone tests at 390 and 320 done by the builder (r2 screenshots, browser.json) and independently repeated by me on the live site.

## ECHO visual list

- **No saturate/grayscale on posters — PASS.** `.facade img{object-fit:contain;filter:none}` (site.css:277); no saturate/grayscale filter exists anywhere in the CSS. Posters render full color (1440-hover.png).
- **Full-color film cards, no crop through his head — PASS.** Posters use `object-fit: contain` over a blurred copy of themselves (site.css:278), so nothing crops; heads intact in 1440-hover.png and 768-full.png.
- **Designed SIAA SEMIFINAL cover — PASS.** Typographic gold-on-navy cover with court-arc motif (site.css:280-281, 265); the YouTube title card never appears as a cover (390-nav.png).
- **Portrait in hero — PASS.** `index.astro:134`, eager + fetchpriority="high", responsive WebP widths 220/360/580 from the 580×720 bar-cropped source; bottom mask fade into navy (site.css:266). BUILD-REPORT-R2.md records "the portrait is a placeholder until the family sends original photos".
- **Profile line Barlow Condensed 700 uppercase 0.08em — PASS.** site.css:269; the 700 weight is self-hosted (`index.astro:4`, woff2 via @fontsource, latin subset).
- **Gold-outline achievement chip — PASS.** site.css:270 (`border:1px solid #f2ce7780`), visible in all top screenshots.
- **No jersey number label — PASS.** No "Jersey #" text anywhere (test `content.test.mjs:40`). The portrait shows the number 3 in the image itself, which the brief explicitly allows.
- **Label sizes 12.5px+ — PASS.** `.vitals dt, .kicker, .source, .film-context, .source-link` set to 13px (site.css:272); intro and nav links 14px (site.css:271). Smallest remaining text is footer links at 12.96px — within the 12.5px floor.
- **Share image 1200×630 with portrait — PASS.** Measured 1200×630 (also asserted in `content.test.mjs:64-66`); portrait on the right third, name and both spec lines on the left. Live `/share.png` returns 200.
- **apple-touch-icon 180×180 — PASS.** Measured 180×180; live 200 (round 1 404 fixed). favicon.ico fallback present (32×32, live 200).
- **Gold play buttons — PASS.** `.play-button{background:var(--accent)}` by default (site.css:279), 48px, bottom-right — gold in every film screenshot, not just on hover.
- **youtube-nocookie — PASS.** All embeds `www.youtube-nocookie.com` (Film.astro:19; test `content.test.mjs:51`).
- **E9 season label — PASS (process).** "last season" retained per spec/COPY.md; the discrepancy with the YouTube title "2026 SIAA Semi Finals" is written up for Donald in COPY-CHANGES-R2.md as instructed, not silently changed.

## Standing rules

- **Facts only from the spec — PASS.** Cross-checked every visible number and claim (see Blake's #3). No traits, quotes, measurables, weight, wingspan, or jersey numbers added. No teammate names (test forbids Eugene Hall / Levi Hyatt).
- **Family-owed content hidden — PASS.** About, Character, coach quote, jersey numbers, highlight reel, parent/coach contacts, season stats, photos: all absent from the HTML; nav links for them removed; fixture test proves they reappear when filled (`content.test.mjs:69-128`).
- **noindex via meta + robots.txt + header — PASS.** Meta in HTML, `public/robots.txt` `Disallow: /`, live `x-robots-tag: noindex, nofollow` header (vercel.json, asserted at `content.test.mjs:62-63`).
- **Exact meta title and description — PASS.** Title "Kayden Merricks | 5'11" PG, Class of 2027 | PKY Basketball" (58 chars) and the 151-char description match COPY.md exactly (test `content.test.mjs:29-34`); live HTML matches.
- **No phone numbers or addresses — PASS.** No `tel:` links (test-forbidden), no street address; "Gainesville, FL" only.
- **No autoplay with sound — PASS.** Zero iframes on load (my no-JS run and the HTML itself); iframes mount only on user click with autoplay=1, which is user-initiated.
- **Reduced-motion fallback — PASS.** All JS motion gated on `prefers-reduced-motion: no-preference` (scripts.ts:113,124); CSS transitions gated (site.css:247,292). My live reduced-motion run: nothing hidden, `scroll-behavior: auto`, zero animations.
- **Content visible without JS — PASS.** My no-JS run: full hero text, all sections, facades as working YouTube links. No `opacity:0` in base CSS (the only `opacity: 0` is `.featured:has(iframe)`, unreachable without a JS click).
- **Tap targets ≥ 44px — PASS.** My live sweep found only the visually-hidden skip link at 1×1 (correct: it expands on focus, site.css:35-45). Buttons 48-60px, nav links 44px min-height, socials 44×44, footer links 44px min-height **and** min-width (site.css:274 — the round-1 9px-wide X is fixed).
- **No horizontal overflow — PASS.** 0 at 320 and 390 live (mine), and 0 at 320/375/390/430/768/800/1440 in the builder's browser.json.
- **CLS 0 — PASS with one observation.** Lighthouse CLS 0; builder's browser.json CLS 0 at all seven widths; my live run measured CLS 0 at 390 but 0.008 at 320 (a single buffered layout-shift sample within 1.2 s of load, likely font swap). 0.008 is far inside "good" (< 0.1) and invisible in the screenshots, but the stated bar is 0, so it is recorded here honestly.
- **Mobile performance ≥ 90 — PASS.** Local mobile Lighthouse: Performance 100, Accessibility 100, Best Practices 100, LCP/FCP 0.75-0.90 s, TBT 0, CLS 0 (proof/r2/lighthouse.json). SEO 66 is the intended noindex preview penalty.

## Motion (against "unique, fun, interactive, high level")

Masked clip-path line reveal on the name, scroll-linked portrait parallax, clip-wipe reveals on section titles, one-time count-ups on the stat numerals, film-card lift + poster zoom on hover/focus, pressed states, and a sliding gold active-section nav indicator (scripts.ts:119-171; site.css:290-292). Court-arc motif in the hero and film-strip dashed edge on the film section give the page its own identity in navy + the one gold. All transform/opacity/clip only, reduced-motion gated, CLS-safe, and none of it touches a player. It is tasteful and coherent rather than showy — there is no scroll storytelling beyond the portrait drift — but it satisfies the brief's list and stays out of the coach's way.

## Copy reconciliation (visible text vs COPY.md vs COPY-CHANGES-R2.md)

I extracted the full visible text of the built page and diffed it against COPY.md line by line. Every difference is one of the following, and every one is listed in proof/COPY-CHANGES-R2.md:

1. Hero subline cut to the single approved sentence (listed; Donald-approved).
2. Hero button "Contact" → "Email Kayden" as a mailto (listed; label itself is COPY.md:225 wording).
3. Header monogram "KM" + accessible name (listed).
4. "SIAA SEMIFINAL" cover label on film 1 (listed).
5. Stats tiles "31/14/18 PTS" with captions replacing the three repeated game lines (listed, including the " · Kayden Merricks Website Spec, p. 3" research follow-up credit).
6. Trend sentence kept once, with the added "(Kayden Merricks Website Spec, p. 3)" source parenthetical (listed, Donald addendum D2).
7. Academics adds the already-approved school name "P.K. Yonge Developmental Research School" (listed).
8. Contact adds "Copy email" / "Email copied" / "Select the address to copy it." and repeats the address beside the button (listed).
9. Portrait alt "Kayden Merricks in his P.K. Yonge basketball uniform" (listed; follows the COPY.md alt pattern).
10. Removals only: the hero duplicate film card and its poster alt, and the duplicate trend under film 3 (listed).

Pre-existing, non-COPY.md utility strings carried over from round 1 (unchanged in R2): "Skip to content", "Watch on YouTube" (the W1-mandated fallback link), "Play …"/"Open original video" aria labels, and footer labels Email/Hudl/Instagram/X (COPY.md:239 covers the footer bar). Everything else — film titles, results, stat lines, intro lines, honors, contact block, meta title/description — matches COPY.md word for word. **No unapproved copy change found.**

## Observations (not failures)

- The hero portrait and the Columbia/Buchholz posters all derive from the same supplied media-day image (different crops/treatments). A coach sees the same portrait three times; appropriate for the posters (they are the YouTube posters), but a distinct action frame would be stronger once family photos arrive.
- The semifinal video itself opens on a broadcast title card naming other teams. That is the supplied footage; the page correctly keeps it behind the designed cover until play. The "last season" vs "2026 SIAA Semi Finals" wording question is properly parked with Donald.
- The `.featured` CSS/TSX path in Film.astro/site.css is now unused (hero uses the portrait). Dead code, not visible.
- My one-shot CLS sample at 320 read 0.008 (see standing rules).
- Donald's note that the portrait is a studio-style media-day graphic (sparkle backdrop) stands; it is honestly recorded as a placeholder until original photos arrive.

## Grades against A+

| Lens | Grade | Evidence |
|---|---|---|
| UI and visual polish | A | Portrait-led hero, designed semifinal cover, full-color contain posters, editorial stats/academics blocks, one accent, consistent type scale (390-top, 1440-full, 768-full). |
| Motion | A− | Full brief list delivered and safe (name mask reveal, parallax, wipes, count-ups, hover lift/zoom, sliding indicator); polished but intentionally subtle — no deeper scroll storytelling. |
| UX and flow | A | One tap to email from the hero, one tap to film, in-page players with keyboard focus, copy-email with live feedback, active-section nav, Contact always visible. |
| First five seconds | A | At 390×844 the first screen holds his face, name, profile line, achievement chip, subline, vitals, both actions — and the first film card with "Kayden scored 31 points." (line bottom y=815 of 844, 390-top.png). |
| Trust | A− | Every number sourced and attributed (MaxPreps named on the two game lines/tiles, spec cited for the semifinal and trend). Held back only by the pending Donald ruling on the semifinal season label and the family-owed coach/parent contacts. |
| Mobile | A | 61px one-row header with pinned Contact, one-row vitals, first film in the opening view at 390, zero overflow at 320/390 (my live check), 44px+ tap targets, 320px layout holds. |
| Speed and accessibility | A | Lighthouse mobile 100/100/100, LCP 0.75 s, TBT 0, CLS 0 (single 0.008 sample at 320 noted), axe zero violations at 390 and 1440 (mine, live) and in the builder's runs, reduced-motion and no-JS both verified live. |
| SEO and sharing | A− | Exact title/description, one H1, JSON-LD Person + SportsTeam parses, og:url added, 1200×630 portrait share card, 180×180 touch icon, favicon fallback. noindex is intentional for preview; spec's action-photo share image awaits family photos. |
| Copy | A | Matches COPY.md everywhere except the ten documented, process-approved changes; no unapproved word found. |
| Facts | A | Full trace to spec.txt/COPY.md with sources named on the page; nothing invented, nothing rounded, no placeholder facts. |

## Ranked fix list to reach A+

The bar as defined (zero blockers, no FAIL, no visible unfinished element) is met, so nothing is strictly required. In priority order:

**Fix now (cheap polish)**
1. Re-check CLS at 320px on the production deployment; if the ~0.008 sample reproduces, add `size-adjust` overrides to the two @font-face blocks.
2. Delete the now-unused `.featured` styles/props (Film.astro, site.css) so the stylesheet documents only what ships.
3. When a second suitable frame exists, differentiate the Columbia/Buchholz poster crops from the hero portrait so the same studio portrait does not appear three times.

**Blocked on family content (largest remaining gaps, in impact order)**
1. Highlight reel (2-4 min) for the hero/Highlights slot — the last piece of the spec's "film first" hero.
2. Original photos: action shot (also upgrades the share image from the media-day graphic), uniform headshot, 8-12 gallery photos — retires the portrait placeholder note.
3. Donald's ruling on the semifinal season label ("last season" vs the 2026 YouTube title).
4. Season averages (current + prior) with the MaxPreps source link, and the current schedule with big games marked.
5. About in Kayden's own words, character items, and one permitted coach quote — the "even better kid" half is currently carried by the 4.2 GPA alone.
6. Jersey number/color per film ("find Kayden" help), verified measurables, and publishable parent/PKY coach contacts.
7. PKY school colors confirmation and the real domain (kaydenmerricks.com), which also lifts the preview noindex.

GRADE: A+
