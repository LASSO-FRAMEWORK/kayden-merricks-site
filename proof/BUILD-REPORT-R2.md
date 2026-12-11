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
