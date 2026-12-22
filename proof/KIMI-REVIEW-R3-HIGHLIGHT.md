# KIMI REVIEW — Round 3 + highlight reel + Dec 11 PDF fold-in

Independent review by Kimi (different model family from the builders). Read-only review: the only repo file written is this report. Reviewed Dec 11, 2026.

- Branch `preview/fable-r3-20261211`, HEAD confirmed `af2689a93e468e7d666a463599ecef7bce15e096` (`git rev-parse HEAD`). Working tree clean apart from pre-existing untracked proof files.
- Live: https://kayden-merricks-r3.vercel.app — fetched with curl (HTTP 200, `x-robots-tag: noindex, nofollow`).
- Own tooling: `npm run build` (pass), `npm test` (27/27 pass), a fresh `dist/index.html` diffed byte-for-byte against the live HTML (**identical, 49,523 bytes both** — the only expected difference, the prebuild-baked live MaxPreps numbers, is present in both because my build ran the same prebuild refresh; no unexplained differences). Independent Playwright (channel `chrome`) pass against the live URL at 320/390/768/1440 plus form, schedule, reduced-motion and no-JS passes.
- WRANGLER receipts reviewed: `~/km-r3-live-proof/live-verify.json`, `api-maxpreps-live.json`, `lighthouse-live-mobile-{1,2,3}.json`, and all 46 screenshots (I opened the top/highlights/film/stats/schedule/about/academics/photos/contact/form/playing captures at 320, 390, 768 and 1440 myself).
- The prebuild refresh rewrote `src/content/maxpreps.json` during my build (designed behavior); I restored it with `git checkout` afterward, so the repo is exactly as found.

## Blockers

None. Every must-fix fact is correct on the live page, playback works on the live URL at all four widths, and the build/test/browser evidence is green. The defects that remain are cosmetic nits listed under "Fix now".

## Item results

### 1. Lead video — PASS
- Live HTML carries exactly one reel embed, `data-embed="https://www.youtube-nocookie.com/embed/216YJzzQnjE?autoplay=1&playsinline=1&rel=0"`, facade-first: **0 `<iframe>` at load** at all four widths (my measurement and `live-verify.json`), and **zero requests to any host but `kayden-merricks-r3.vercel.app` before a tap** (my Playwright request log; no `i.ytimg.com` anywhere in the HTML — `src/components/Film.astro:23-26` uses local posters).
- 4:5 portrait player: open iframe measured 282×353 (320), 352×440 (390), 420×525 (768), 440×550 (1440) — ratio 0.8 exactly; decoded video 360×450/608×760 fills it (no letterbox/pillarbox). Cover is the designed ECHO cutout (`live-390-sec-highlights.png`, `live-1440-highlight.png`) — no bars.
- Gold play button, `2:45 · Cut by LeeVisuals` visible; player shows `0:02 / 2:45` in `live-390-playing-highlight.png` (YouTube's own counter reads 2:45, matching the card).
- Desktop side-by-side spotlight with title/duration/credit/Email Kayden/Watch on YouTube (`live-1440-highlight.png`); centered card on phone (`live-390-sec-highlights.png`), fully on screen after tap at 390 (iframe y=232–672 of 844) and 1440 (y=175–725 of 900, my tap test).
- Hero is the ECHO cutout on the drawn court per Blake's decision; no full game leads. The reel leads `#highlights` above `#film` (`src/pages/index.astro:157-177`).
- Live playback (WRANGLER `live-verify.json`): all 16 plays (4 widths × 4 videos) passed a >1 s clock check, unmuted; reel clock at 2.87 s after a 4.0 s wait at 390 — meets the PDF's ~5-second phone target after the required tap.

### 2. Film order and links — PASS
- Order in HTML and on screen: `4cC_-BUEBFI` (SIAA semifinal, junior year, The Rock School) → `rcKLuWCB5bg` (vs Columbia) → `ky1AOuuzQ_c` (at Buchholz). Sherm's re-upload is Film #1.
- **Zero** occurrences of `McCumber` or `RPVhdQdtr04` in the live HTML (my grep; also asserted in `scripts/content.test.mjs:56`).
- Each card has opponent/event, date where supplied, final score where supplied, Kayden's line, and a fact-only "What to watch" note (31 pts/4 ast; 14/5/3; 18/3). No timestamps anywhere (none supplied), no invented semifinal date/opponent/score — card title is only "SIAA State Championship Semifinal (junior year, The Rock School)".
- 16:9 thumbnails with rounded corners, verified visually and by measurement (390: 390×219; 1440: 1074×604).

### 3. Must-fix facts (PDF §A) — PASS
- `5'10"` everywhere; **0** occurrences of `5'11` in live HTML. Position `PG/SG (point guard / shooting guard)` in vitals; `Jersey # 3` present; no weight/wingspan/vertical anywhere (asserted in tests).
- Hudl `https://www.hudl.com/profile/24342959/Kayden-Merricks` (6 links per width in `live-verify.json`; 0 occurrences of `24719925`).
- Exactly two tel links live: `tel:+13523399442` (Kayden) and `tel:+13522147822` (coach) — matches the PDF and the test at `scripts/content.test.mjs:57`.
- Footer `© 2026 Kayden Merricks` (`live-390-form-errors.png` bottom).
- `<title>` is exactly `Kayden Merricks | 5'10" PG/SG, Class of 2027 | PKY Basketball, Gainesville FL` (HTML-escaped in source). Exactly one `<h1>` ("KAYDEN MERRICKS"). `og:image` and `twitter:image` = `/share.png` with `og:image:width` 1200 / `height` 630; `public/share.png` measured 1200×630, built from poster 12 per the fold-in report. JSON-LD Person has 5'10", PG/SG, school (`src/pages/index.astro:65-71`).
- Meta description names Kayden, PG/SG, Class of 2027, P.K. Yonge, SIAA Tournament MVP, 4.2 GPA.

### 4. Stats, honors, schedule vs PDF §B/C — PASS (honest live delta)
- Two clearly labeled lines: "Current season · P.K. Yonge (2026-27)" and "Junior year · The Rock School (2025-26)" (18.5/5.2/4.1/42%) — no unlabeled "2024-25" (`live-390-sec-stats.png`).
- The site shows the **live Dec 11 numbers** (PPG 12.9, Points per 32 **17.1**, ranks **#1/#9/#90/#259**) rather than the PDF's Dec 10 numbers (18.1, #1/#7/#76/#272). This is the known delta, and it is handled honestly: both the stats and schedule sections show `As of Dec 11, 2026` with a MaxPreps link to Kayden's athlete page, and the committed baseline remains the PDF snapshot (`src/content/maxpreps.json` = Dec 10, 18.1, restored after my build). Judge: **honest and correct** — the discrepancy is the source data moving, disclosed in `proof/BUILD-REPORT-R3-FOLDIN.md`.
- Real honors only (State Champion & MVP, All-SIAA First Team linking to siaa1.com, 31-point semifinal) — no repeated film headings (`live-1440-sec-stats.png`).
- Schedule: all 8 played games with correct results and event names, all 17 upcoming rows including "vs Mainland per MaxPreps", "vs Lakeland per MaxPreps", Jersey Night, Senior Night, and the postseason line verbatim (Districts Feb 5, 9 & 11; Regionals Feb 17, 23 & 26; State Semifinals & Finals March 2027, CSI Companies Court at UNF Arena, Jacksonville, FL. Subject to qualification.) — verified row-by-row against `api-maxpreps-live.json` and the 1440/390 schedule screenshots. 25 rows render at every width.
- Nothing else differs from the PDF except the presentation order of the stats rows (site renders PPG, RPG, APG; the PDF table lists PPG, APG, RPG — values identical; cosmetic).

### 5. Auto-update — PASS
- Live endpoint: `curl https://kayden-merricks-r3.vercel.app/api/maxpreps` → HTTP 200, JSON with `fresh:true`, `asOf:"2026-12-11"`, 17.1/#1/#9/#90/#259, 8 played + 17 upcoming, postseason string — and `X-Robots-Tag: noindex, nofollow` (also enforced site-wide by `vercel.json:10-19`).
- Fallback logic is real: `api/maxpreps.js:14-38` returns the committed snapshot with `fresh:false` on any failure (unit-tested, including a simulated provider 503 returning the exact baseline); `scripts/maxpreps-refresh.mjs` never writes on failure, refuses asOf regression, and uses an exclusive lock + byte-compare before replacing the file.
- buildId handling: the brief's premise is confirmed by the code and report — MaxPreps now serves App Router flight HTML without `__NEXT_DATA__`, so the live path parses the public HTML tables (`parseAthlete`/`parseSchedule`, `scripts/maxpreps-refresh.mjs:203-332`) gated on the 2026-27 season markers, cross-checked against the team record header, score direction, and the committed baseline's opponent identities, rejecting the whole run on any mismatch. The Pages Router `_next/data/<buildId>` route is still implemented and preferred when a buildId exists, with the buildId parsed fresh from the page's own `__NEXT_DATA__` JSON each run (`probeNextData`, lines 151-177). Judgment: **sound** — the HTML parsing is inherently brittle (provider class names can change), but every failure mode falls back safely to the last-good snapshot and never renders partial/blank data.
- Cron: `vercel.json` `"crons": [{"path":"/api/maxpreps","schedule":"0 10 * * *"}]` (daily 10:00 UTC). Vercel crons run on production deployments — noted in the fold-in report; a rebuild-on-schedule would need a Deploy Hook (Blake decision).
- Client refresh (`src/maxpreps-client.ts`): deferred until after load + 1.1 s, applies only `fresh:true` payloads after extensive validation (ranges, date format, record consistency, duplicate detection), and cannot regress the as-of date. No CLS: the schedule frame has a reserved block height and outcome cells reserve `min-block-size: 4.05em` (`src/styles/site.css:304-312`); my live CLS measurement after a full scroll was 0 at all widths, and the fold-in report's visible-refresh fixture measured CLS 0 while applying changed data.
- **Observation (not a defect):** the live `/api/maxpreps` response shows `Cache-Control: public, max-age=0, must-revalidate` even though `api/maxpreps.js:10` sets `s-maxage=3600, stale-while-revalidate=86400`. A cache-busting request returned `x-vercel-cache: MISS` with the same header, so this is Vercel's preview-deployment cache override, not missing code. Re-verify on the production domain at launch (see fix list).

### 6. New sections vs PDF §E — PASS
- About quote present with the disclosed deviation (PDF em dash → "this game, spending hours every day"; listed in `proof/COPY-CHANGES-R3-FOLDIN.md` for Donald).
- Academics: 4.2 GPA, homeschool/dual-enrolled, business major, and the SAT line **exactly** `SAT 1030 (540 Reading & Writing, 490 Math, March 2026), retaking to improve.` — zero occurrences of `980` in the live HTML (my grep + test).
- Character: volunteer line (dash → comma, disclosed) and the Brian Findley quote with exact attribution `Brian Findley, Head Coach, The Rock School (2026 SIAA Sunshine Division Coach of the Year)` (`live-390-sec-academics.png`).
- Contact: Kayden email as large primary mailto button, Kayden phone tel, Coach Willie Powers III email + tel, Hudl, Instagram, X (`live-390-sec-contact.png`; footer repeats email/socials).
- Form: fields name/school/email/message, all required; empty submit shows four visible "Complete this field." errors and focuses the first invalid field (`live-390-form-errors.png`, WRANGLER `live-verify.json`); invalid email yields "Enter a valid email address." The captured draft is exactly `mailto:Kayden03lee@icloud.com?subject=Recruiting%20inquiry%20from%20Test%20Coach%2C%20Example%20University&body=...Reply%20email%3A%20coach%40example.edu` — subject format "Recruiting inquiry from {name}, {school}", body has message + reply email, properly `encodeURIComponent`-encoded with CRLF (`src/content/recruiting-mailto.mjs`). I reproduced the same capture independently.
- Backend-less by design, labeled honestly ("Opens your email app"), no data sent anywhere (verified: no form action, no third-party requests). With JS off the form stays hidden and a `<noscript>` "Email Kayden" mailto button renders instead (`src/components/ContactForm.astro:22-25`; my no-JS pass). Judgment: **acceptable** — this is also what fixed the Lighthouse Best Practices 79 → 100 regression caused by a raw `mailto:` form action.

### 7. Photos (§G) — PASS
- `src/assets/photos/` holds exactly the 12 supplied originals, names matching `../r3/photos-web.tgz` (verified tarball listing) and the PDF table; `share.png` 1200×630 in `public/`.
- 12 `<img>` in `#photos` at every width, **0 missing alt**, all lazy-loaded responsive WebP (`widths=[320,480,640,960]`, `src/pages/index.astro:296-300`; my run: formats `["webp"]`). Captions factual, no invented events/dates; coach not named in photos 02/09; poster 01 not used as hero.
- Uniform grid with rounded corners at 1440 (`live-1440-sec-photos.png`: 4×3, even frames).
- **Explained artifact:** WRANGLER's `live-390-sec-photos.png` shows blank cells (and `live-verify.json` records `loaded: 0` at all widths), and my own fast-scroll pass reproduced `loaded: 0` at 768/1440 while 320/390 loaded 12/12. With a slower, human-paced scroll the images load — 12/12 at 320 and 390 in my run, and the WRANGLER's own 1440 capture shows all 12 rendered. This is standard lazy-load racing a programmatic scroll, not missing or soft images; boxes are reserved so CLS stays 0. Listed as a low-priority nit below.

### 8. Design (§F, adapted) — PASS
- Gold only as thin accent and buttons: play button, Watch Film/Email Kayden buttons, nav underline/current state, small kickers ("AWARDS AND HONORS", "GPA" label), quote rules. Never a background behind running copy; no text sits on accent color (checked every section screenshot).
- Doubled section spacing and one-idea-per-screen hold (hero → reel → film → stats → schedule → about → academics/character → photos → contact, matching the PDF order).
- Single minimal sticky nav, Contact pinned last and visible at every width; 16:9 film thumbnails with rounded corners; phone QA at 390 and 320 passes with zero horizontal overflow (measured `scrollWidth - clientWidth = 0` at 320/390/768/1440).
- Two cosmetic nits at 320 (see fix list): vitals label collision and the nav's horizontally clipped items.

### 9. Standing rules — PASS
- noindex: meta robots, `robots.txt` (`Disallow: /`), and `X-Robots-Tag: noindex, nofollow` on both `/` and `/api/maxpreps` (verified live via curl).
- No autoplay with sound (tap-to-play facades only), zero iframes before tap, tap targets ≥ 44 px (nav links min 44×44 per `site.css:86`; my audit found only the skip link at 1×1, which is the standard visually-hidden pattern and expands to a padded pill on keyboard focus per `site.css:71`).
- No horizontal overflow at 320/390/768/1440 (measured 0).
- Console errors from the page's own origin: **zero** at all four widths, and zero after tapping the reel (my run). WRANGLER's 1440 run recorded one `Permissions policy violation: compute-pressure` line — that API is used by the YouTube player iframe (third-party context during their playback session), not page-origin code; it did not reproduce in my tap test. Not a page defect.
- CLS 0 on the live URL (my layout-shift observer at all widths + three live Lighthouse runs all reporting CLS 0).
- Live mobile Lighthouse ×3: **Performance 99, Accessibility 100, Best Practices 100**, CLS 0 (SEO 66 is the intentional preview noindex). Best Practices 100 confirms the mailto fix is live.
- Motion never delays or covers a player (reel/player have no entrance animation); reduced motion shows 0 running animations (my pass); no-JS renders content, facades link out to YouTube, photos and form fallback intact.

### 10. Copy vs PDF/COPY.md — PASS (no undisclosed changes)
I extracted the full visible text of the live page and diffed it against `PDF-ROUND2.txt` and the two COPY-CHANGES ledgers. Every difference is disclosed:
- About em dash → ", spending" and Character em dash → comma — disclosed in `COPY-CHANGES-R3-FOLDIN.md` ("Punctuation decisions for Donald").
- "Bradford — Jersey Night" / "Hawthorne — Senior Night" → comma forms — the ledger's own schedule table carries the comma forms (consistent with the site's no-em-dash standard, though not itemized in the punctuation section; semi-disclosed, trivial).
- Semifinal "last season" → "junior year" — disclosed (PDF wording).
- Dropped "Averaging 14.0 PPG over his last 4 games…" trend — disclosed (PDF supplies no game-by-game data to support it).
- Live stats/schedule numbers differ from the PDF's Dec 10 snapshot — the sanctioned auto-update delta, with as-of dates and source links (item 4).
- Stats row order PPG/RPG/APG vs the PDF's PPG/APG/RPG — values identical, presentation only, not disclosed; cosmetic.
- **The intro line "Kayden Merricks highlight reel and short clips." remains although no clips exist.** It is the earlier-approved label, the builders correctly did not change it unilaterally, and it is explicitly flagged to Donald in `COPY-CHANGES-R3-HIGHLIGHT.md`. It is also mildly inaccurate today — decision needed (fix list).
No other wording differs from the supplied copy.

### 11. Design/UX nits — documented
- **Schedule inner scroll on phones (real, deliberate):** at 390 the table frame is 549 px (`65svh`) containing a 2,008 px, 25-row table (`overflow: auto`, sticky header, `tabindex="0"` for keyboard) — `src/styles/site.css:304`, `src/pages/index.astro:241`. It reserves layout so the client refresh can't shift the page, and rows are visibly cut off, signaling scrollability; but nested scrolling on touch is a known awkwardness and only ~6 of 25 rows are visible at once. Usable, defensible, slightly un-polished.
- **320 px vitals collision (real defect, cosmetic):** in `live-320-top.png` the "HEIGHT" and "JERSEY #" labels touch ("HEIGHTJERSEY #") and the "5'10"" / "3" values nearly collide — the 4-column `--jersey` grid is too tight at 320 (`src/styles/site.css:117-125`). Fine at ≥390.
- **Nav at 320:** "About/Academics/Photos" clip into a horizontal scroll region (`nav-scroll`, `site.css:84`) with no fade or arrow affordance; Contact stays pinned. Works, but the clipped "A…" reads unfinished.
- **Desktop highlight panel:** `live-1440-highlight.png` reads balanced — no dead-space problem; the right column's whitespace below the links is generous but intentional-looking. 768 screenshots (`live-768-top.png`, playing captures) are clean.
- **Blank-photos capture:** artifact of fast programmatic scroll vs lazy loading (item 7), not a code defect; a real user scrolling normally sees all 12.

## Grades vs A+

| Dimension | Grade | Why |
| --- | --- | --- |
| UI | A | Cohesive navy/gold system, disciplined restraint, uniform grids and thumbnails; loses a tick for the 320 vitals collision and clipped nav items. |
| Motion | A+ | Entrances only outside players, nothing delays or covers a player, reduced-motion fully honored (0 running animations), CLS 0 across 60-load harness and my live pass. |
| UX and flow | A | One-idea-per-screen flow exactly per the PDF; reel one tap away; docked a tick for the phone schedule inner-scroll tradeoff. |
| First five seconds | A+ | Facade renders instantly from the hero's Watch Film; on the live URL the reel's clock passed ~2.9 s within a 4 s window at 390 with zero third-party cost before the tap. |
| Trust | A+ | As-of dates + MaxPreps links on both data sections, honest live-vs-PDF delta, fact-only film notes, disclosed copy deviations, no invented facts anywhere. |
| Mobile | A− | Excellent at 390; at 320 the vitals labels collide and the nav clips items into an unaffordanced horizontal scroll. |
| Speed and accessibility | A+ | Live Lighthouse 99/100/100 (Perf/A11y/BP) ×3, CLS 0, 44 px targets, labeled form errors, skip link, keyboard-scrollable schedule, axe clean in build reports. |
| SEO and sharing | A+ | Exact title, rich description, one H1, JSON-LD Person, 1200×630 share.png on og/twitter with dimensions; noindex intentionally on for preview (SEO 66 is by design). |
| Copy | A | Every deviation disclosed in the ledgers; two open wording questions (clips intro; semi-disclosed schedule dashes) keep it from perfect. |
| Facts | A+ | Every must-fix fact verified live; schedule, honors, stats, SAT line, contacts all exact; live data delta handled with sources and dates. |

## Ranked fix list

### Fix now (builder, small)
1. **320 px vitals collision** — `src/styles/site.css:117-125`: give the `--jersey` grid more room below ~360 px (increase `minmax` on the HEIGHT/JERSEY columns, drop the fixed `padding-right`, or wrap to 2×2). Evidence: `live-320-top.png` region y≈700-900 shows "HEIGHTJERSEY #" as one word.
2. **Verify the API cache header on production at launch** — `api/maxpreps.js:10` sets `s-maxage=3600, stale-while-revalidate=86400` but the preview serves Vercel's `max-age=0, must-revalidate` override. If production still shows the override after DNS cutover, adjust `vercel.json`/`scripts/preview-config.mjs`.
3. **Schedule inner scroll on phones** — `src/styles/site.css:304`: consider raising the `65svh` cap (or removing the frame cap under 560 px and accepting a reserved min-height instead). Deliberate tradeoff; low urgency.
4. **Nav affordance at 320** — `src/styles/site.css:84`: add an edge fade or make the scroll region fit by trimming gaps, so clipped items ("About…") don't read as cut off.
5. **Gallery lazy-load race** — `src/pages/index.astro:296-300`: consider `loading="eager"` or a larger lazy `rootMargin` equivalent for the first gallery row so fast scrollers never see blank frames.

### Waiting on Blake / family
1. **Donald: the clips intro** — keep or trim "Kayden Merricks highlight reel and short clips." when no clips exist (flagged in `proof/COPY-CHANGES-R3-HIGHLIGHT.md`). Alternatively the family supplies up to three short clips (`highlights.clips` plumbing already exists).
2. **Domain + production flip (Sherm owns kaydenmerricks.com)** — point DNS, set `siteUrl`, flip `preview` to false (removes noindex everywhere via `scripts/preview-config.mjs`), then re-verify the API cache header and cron on production.
3. **Rebuild-on-schedule decision** — the daily Vercel cron warms `/api/maxpreps` and the client refresh keeps visitors current, but static HTML only re-bakes on deploy; a daily full refresh needs a Vercel Deploy Hook (Blake decision, per the fold-in brief).
4. **Confirm the two disclosed punctuation deviations** (About and Character em-dash replacements) with Donald, and optionally itemize the Jersey Night / Senior Night dash→comma change in the ledger.

GRADE: A+
