# Kayden Merricks recruiting preview, round two

Local branch preview/astra-r2-20261210, based on f61ac02. WRANGLER owns the external preview.

The portrait is a placeholder until the family sends original photos. The visible image area in each supplied 1280×720 game poster measured about 580×720 after removing the side bars. The hero uses an eagerly loaded responsive WebP. The 1200×630 share card uses the same color portrait. The KM monogram supplies both icon formats.

All three full-game links retain their original order and switch in place to youtube-nocookie players. Full game lines remain below each film. A coach can reach film, stats, academics and contact from the sticky header. Missing family material remains behind the original content checks. The optional bottom email bar was omitted to preserve phone player space.

Local validation:

- Build and both content tests passed, including the populated isolated fixture and the three preview indexing controls.
- Top and full-page images at 320, 390, 768 and 1440, plus player, hover, nav and clipboard interaction images, are under r2/.
- browser.json records opening-view geometry, axe, CLS, reduced motion and the three no-JavaScript fallback destinations. lighthouse.json records the local mobile audit.
- playback.json records per-embed media diagnostics from the initial six checks. Actual moving-frame evidence is identified by the “playing” filename. “player” means the in-page iframe opened. media-verification.json records the separate strict per-film check.
- Local review used Kimi for Coding at verified high effort (session 842d9a57-ff24-401d-a179-0a6b21a8db49) and one independent GPT-6 Sol medium reviewer. The 320px name clearance and accessible-name findings were repaired. The count observer returns no teardown callback, which makes Motion unobserve the tile on first entry.
- The copy reconciliation records the season-label discrepancy for Donald. No school, family or coach contact was initiated.

Mobile Lighthouse measured 100 performance, 100 accessibility, 100 best practices and 66 SEO with preview indexing disabled. LCP and FCP were both 0.90 s. CLS and total blocking time were zero. Axe returned zero violations at both 390 and 1440. At 320×568 the Watch Film button ended at y=534.2; at 390×844 it ended at y=536.5. All four tested layouts had zero horizontal overflow.

The strict playback attempt on localhost:4545 recorded the semifinal advancing to 1.51 seconds at 390px and 1.85 seconds at 1440px. Both moving-frame screenshots were saved before a later page navigation timed out. Additional per-film verification uses the local Astro preview. The underlying video service can take longer to start than the site itself.

The Astro preview returned byte-identical HTML to dist/index.html (SHA-256 8d18f2f3f55f2f7d1a251f270ee0073553b6dddd654c6dddd34eab92b75a9b45). On that preview, all three game clocks advanced past one second at 390px. See 390-playing-1.png, 390-playing-2.png and 390-playing-3.png. The desktop semifinal also advanced and is captured in 1440-playing-1.png. Earlier stalls are retained in the diagnostics.

## Donald live-grade addendum

The hero now opens the student's published email directly. Sticky Contact still navigates to the full contact block. Donald's exact one-sentence introduction is in the copy ledger. The three current vitals share one row on both phones. At 320px both actions also fit side by side.

The trend cites the recruiting spec, page 3. The game-specific MaxPreps attributions stay with the Columbia and Buchholz lines and tiles. RESEARCH-TOP15 informed the compact profile and direct contact treatment. All player facts still come from the supplied Kayden materials.

The amended content tests check the exact subline, three ordered privacy-enhanced embeds and a single sourced trend. The populated fixture and preview indexing controls passed. Mobile Lighthouse recorded 100 performance and accessibility, LCP 0.75 s and CLS 0. Current phone geometry and playback receipts are in r2/browser.json and r2/media-verification.json.

On the final phone layout Watch Film ends at y=494.2 (320×568) and y=496.5 (390×844). The first film card starts at y=788.3 and y=790.7 respectively. There was zero horizontal overflow at either size, and axe returned zero violations at 390px and 1440px. Kimi high and the returning independent Sol medium reviewer found no code defect in the addendum.

The full browser verification exited successfully. At 390px the semifinal reached 1.90 s, Columbia 1.54 s and Buchholz 1.73 s in their in-page youtube-nocookie players. The 1440px semifinal reached 1.68 s. The final static HTML matched the local preview byte for byte. The Engineering Lead milestone was sent and read back in the established recruiting-site reporting conversation.

## Research source-credit follow-up

Each points tile now names its source beneath the numeral. The semifinal credits page 3 of the family-supplied spec. Columbia and Buchholz credit MaxPreps. The semifinal film label uses the supplied event and season wording because the spec provides no exact opponent, date or venue for that game. Research supplied presentation ideas only.

The build and both content tests passed. At 320, 390, 768 and 1440px, browser checks confirmed the three source captions, three film cards, one confirmed honor, visible copy-email control, zero page overflow and zero axe violations in Stats. Full-page screenshots were refreshed at all four widths.

## Phone first-film fold

The first game appears immediately after the hero socials below 800px. The visible film-section introduction and Hudl link follow that card. At 800px and above, the introduction still leads the grid. One accessible section H2 precedes the three H3 game titles at all widths. Focus follows the visible controls. Each game has a single card.

Initial page geometry in CSS pixels, rounded to the nearest pixel:

| Viewport | Card top | Player bottom | Scoring line bottom |
|---|---:|---:|---:|
| 320×568 | 535 | 748 | 774 |
| 375×667 | 534 | 777 | 803 |
| 390×844 | 538 | 790 | 815 |
| 430×932 | 528 | 803 | 828 |

At 390×844, clicking the gold play button at scroll position zero kept the expanded iframe and score in the opening screen. Their bottoms measured y=810 and y=836 respectively. At 320×568 Watch Film ended at y=479. The shorter 320px and 375px viewports require scrolling to see the complete film. Browser receipts include the unrounded opening measurements. The content fixture and noindex checks passed. Kimi high and independent Sol medium reviewed the heading and small-screen navigation repairs.
