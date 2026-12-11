# Round 3 PDF fold-in build

Branch `preview/fable-r3-20261211`. The approved portrait reel is the previous commit, `0dc9c50cf2ca275ab530f14abca894812cb0a59e`. This report covers the second local commit.

## Implementation

- Folded in the corrected profile, honors, two seasons of stats, all 25 schedule rows and postseason, About, academics, character, 12 gallery originals and the supplied 1200 × 630 share image. The R3 cutout and drawn court remain the hero. The supplied portrait reel leads. The three game cards include fact-only viewing notes and use Sherman’s semifinal re-upload.
- Film timestamps and the semifinal’s opponent, calendar date and final score were not supplied. The previous last-four-games scoring trend was dropped because the PDF does not provide the game-by-game data needed to support it.
- Contact includes Kayden’s and Coach Powers’s supplied email and phone links. The form validates four fields, drafts a `mailto:` message and has a native email fallback. No form data reaches the server.
- The schedule uses a keyboard-scrollable table with reserved height. A valid refresh updates the complete schedule, rankings, current stats and both dates together. The junior-year stats, honors and PDF postseason text stay static.

## MaxPreps and Vercel

- The athlete and schedule requests made from this Mac returned HTTP **200** and **200**. Both public pages served the App Router format without a `__NEXT_DATA__` build ID. No live `/_next/data/` JSON request was available. The tested App Router parser reads the public HTML tables and requires matching 2026–27 data. Synthetic Pages Router fixtures verify fresh build IDs, exact JSON URLs, and fallback on HTTP, JSON or schema errors. [Athlete source](https://www.maxpreps.com/fl/gainesville/pk-yonge-blue-wave/athletes/kayden-merricks/?careerid=t5p0jto41g133) · [Schedule source](https://www.maxpreps.com/fl/gainesville/pk-yonge-blue-wave/basketball/schedule/)
- The committed static snapshot uses the PDF’s Dec 10 data. The live Dec 11 probe returned 12.9 PPG, 1.5 APG, 1.5 RPG, 2.4 SPG, 0.1 BPG, 17.1 Points per 32, eight played and 17 upcoming, and ranks #1 district, #9 division, #90 Florida and #259 nationally. The committed PDF baseline has 18.1 Points per 32 and ranks #1, #7, #76 and #272.
- The local Node handler returned HTTP **200**, `fresh:true`, the requested cache policy and the noindex header. A simulated provider HTTP **503** returned HTTP **200** with the exact bundled snapshot and `fresh:false`. Prebuild refresh is best effort and uses an exclusive lock at replacement time to protect newer snapshots.
- The generated cron runs at 10:00 UTC daily on Vercel production deployments. The function and deferred browser request are the live update path. Prebuild bakes verified data into static HTML during builds. A rebuild on the daily schedule would require a Vercel Deploy Hook and Blake’s decision. No Vercel deployment or live cron execution was exercised. [Vercel cron documentation](https://vercel.com/docs/schedules/cron-jobs)

## Assertion changes

| Previous assertion | Fold-in assertion and reason |
| --- | --- |
| Schedule, About and Photos absent | All eight requested sections exist exactly once. The PDF supplies these sections. |
| 5'11", PG, 2025 honor, shorter SEO title and prior description | Assert the supplied 5'10", PG/SG, 2026 honor, title, updated meta and Person data. |
| Jersey and all tel links forbidden | Assert jersey 3, exactly one Kayden phone link, and the one supplied coach phone link. Unverified measurables and family contact remain absent. |
| Old semifinal ID, last-season title and single scoring line | Require the supplied re-upload ID, junior-year title, four assists and three viewing notes. Reject the prior uploader name and video ID. The 390px one-scroll check requires the updated line. |
| Previous Columbia and Buchholz labels, scores and trend | Assert the supplied dates, details, final scores and stat lines. Reject the unsupported trend. |
| Season/character copy and blockquotes absent | Require both labeled seasons, actual honors, verified SAT, the authored sections and the coach quote. Reject 980, old height and obsolete Hudl ID. |
| Optional fixture put a zero in the old stats object | The fixture now writes zero to the snapshot’s current PPG, asserts the rendered zero, and still exercises optional alternate media, profile fields, awards, schedule, quotes and photos. |
| Three vitals and limited visible nav | Assert four vitals, every destination in order, mobile link clearance, Contact pinned last and the original above-the-fold checks. |
| Unconditional cover inspection | Wait for the lazy portrait cover to decode before measuring it. Scroll the specific full-game card into view before the original play-button hit test. |
| Playwright hid the caret for screenshots | Capture with the original caret setting. The screenshot helper no longer leaves empty inline style attributes on the four form controls in the reduced-motion check. |
| Playback assertion aborts on first failed video | Keep the same genuine one-second threshold, 45-second clock window and three attempts. Record every outcome before failing the run. |

Zero initial iframes, local covers, indexing controls, no initial HTML video, the no-JS and reduced-motion checks, and the original case coverage stay in force. The suite adds phone and form checks, 12 responsive gallery images, the cron in both configurations, synthetic fresh and malformed responses, and a concurrent snapshot replacement test.

## Local verification

- The build completed and `npm test` passed 27 of 27 tests, including the filled fixture and 24 provider, function and persistence tests. The verification build used `MAXPREPS_SKIP_REFRESH=1` to match the committed Dec 10 snapshot. The live refresh was also exercised separately.
- Chrome’s four-width layout run passed. Every viewport had zero page-origin errors, zero initial iframes, and no horizontal overflow. Reduced motion and no-JS checks passed at every width, and axe reported zero violations at 390px and 1440px.
- The dedicated CLS harness measured **0 across 60 loads** at 320, 390, 768 and 1440px, including normal loads, scrolling and fonts delayed by 900 ms.
- The visible-schedule browser fixture applied a score, moved a game, added a game and removed an unavailable rank. Both section heights stayed fixed with CLS 0. The malformed response retained the old data and both dates.
- Final local mobile Lighthouse measured **94 Performance**, **100 Accessibility**, **100 Best Practices**, **CLS 0**, **LCP 2.71 s**, and **TBT 36.5 ms**. The earlier design check scored 98. The preview’s indexing controls account for its SEO score of 66.
- All four watch-page links, Hudl, Instagram, X and the All-SIAA selection link returned HTTP 200 in direct link checks. Chrome verified both tappable phone links, coach email link, form errors and both headings’ dates and sources.
- The 390 × 844 opening view measures Watch Film bottom y=499.3 and reel start y=705.1. One viewport down, the semifinal card starts at y=448.1 and the updated 31-point line ends at y=725.9.

## Playback evidence

| Viewport | Open portrait box | Videos that passed one second |
| --- | --- | --- |
| 320 × 568 | 282 × 353 | Columbia |
| 390 × 844 | 352 × 440 | Buchholz |
| 768 × 1024 | 420 × 525 | Reel, Columbia, Buchholz |
| 1440 × 900 | 440 × 550 | Reel |

All 16 iframe cases mounted and fit within their viewports. Six of 16 passed the playback clock gate. Chrome reported `net::ERR_SOCKET_NOT_CONNECTED` when fetching the public embed document. A direct top-level Chrome navigation also timed out. The semifinal’s watch page, oEmbed metadata, and embed HTML returned HTTP 200 in direct requests, and one Chrome diagnostic mounted the provider’s video element. The clock did not advance in the measured semifinal runs. A focused Chrome retry also failed to advance the reel at 320px and 390px. Local Chrome did not meet the PDF’s five-second phone playback target. The strict playback test continues to require each clock to pass.

The proof directory contains all four layout widths, section and whole-page screenshots, reduced motion, no-JS, separate browser and playback receipts, and real playing screenshots where the clock advanced. Frames captured without a verified clock are labeled `open-unverified`.

## Review and operating limits

Kimi K3-256k ran the substantive review at verified high effort. One independent GPT-6.2 Sol medium review found source-integrity and refresh-race defects. The same reviewer confirmed closure after the repair. The refresh checks the 2026–27 season explicitly. An interrupted local process that leaves the exclusive write lock behind causes later prebuilds to retain the last good file.
