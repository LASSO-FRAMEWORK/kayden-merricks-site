# Round 3 highlight reel build

Branch `preview/fable-r3-20261211`, based on `6319a0f`. Scope is the local preview.

## Changes

- Highlights leads with Kayden’s 2:45 reel and the supplied 1080 × 1350 cover. Astro serves the cover as responsive, local WebP files. The gold control mounts a privacy-enhanced YouTube iframe on click with inline playback enabled.
- The cover and iframe use the same reserved 4:5 box. At 900px and up, the player sits to the left of the title, editor credit, Email Kayden button and YouTube link. At narrower widths the title precedes the player, with the duration and credit together below it.
- The reel uses the existing gold open outline. The reel player and its cover have no entrance, tilt, glow or pulse. Opening scrolls instantly only if the player would be clipped by the header or viewport edge.
- Watch Film goes to Highlights. The Film nav link goes to Full Game Film and marks both film sections active. The three original games follow Highlights, with their original labels, stat lines and in-place playback. Contact is the last nav item.
- The browser and CLS proof commands write to `proof/r3-highlight/`. The copy ledger records the existing wording and asks Donald whether to trim the mention of short clips.

## Verification

- `npm run build` completed and `npm test` passed both content tests, including the filled fixture.
- `node scripts/cls.mjs` measured CLS 0 on all 60 loads across 320, 390, 768 and 1440px. The runs covered normal loads, a full scroll, and fonts delayed by 900 ms.
- Local mobile Lighthouse measured **100 Performance, 100 Accessibility, 100 Best Practices, and CLS 0**. LCP was 1.81 s, FCP 0.76 s, TBT 5.5 ms, and Speed Index 1.48 s. SEO scored 66 with the preview indexing controls in place. The concurrent run scored 84 with 602 ms of blocking time. The recorded score is from the rerun after the concurrent browser checks stopped.
- At 1024 × 600 the reel opened at about y=87, below the 70px header. The 397 × 496 iframe contained a decoded 360 × 450 video that filled the player.
- The static checks cover one Highlights section in the built preview HTML, no initial iframe or video, no YouTube thumbnail URL, the preview indexing controls, hidden family-owed sections, and the original game facts.
- The card uses the supplied 2:45 duration. YouTube's own controls display 2:44 in the 390px playing screenshot. The Chrome harness checks the `playsinline=1` embed parameter.

## Chrome playback and layout

`node scripts/browser.mjs` passed all 16 playback checks on the first attempt. Each width had zero iframes and zero third-party requests before activation, zero horizontal overflow, zero page-origin errors, and CLS 0. Reduced-motion and no-JS checks passed at every width. Axe found zero violations at 390px and 1440px.

| Viewport | Open reel in CSS px | Open reel vertical bounds | Iframe mount after tap | Reel clock at pass | Wait for reel clock |
| --- | --- | --- | --- | --- | --- |
| 320 × 568 | 282 × 353 | y=107.3–459.8 | 88 ms | 1.27 s | 31.5 s |
| 390 × 844 | 352 × 440 | y=232.1–672.1 | 71 ms | 1.52 s | 23.6 s |
| 768 × 1024 | 420 × 525 | y=280.0–805.0 | 108 ms | 1.24 s | 30.4 s |
| 1440 × 900 | 440 × 550 | y=174.6–724.6 | 64 ms | 1.47 s | 23.5 s |

The decoded 360 × 450 video filled the iframe at each width, and the player dimensions stayed fixed through the swap. The harness applies the existing 45-second clock check and up to three attempts per video. It starts playback muted in Chrome to measure clock advancement. Screenshots and the browser, CLS and Lighthouse receipts are in `proof/r3-highlight/`.

## Review

- The initial Kimi source mapping used the CLI's existing high-effort default.
- Kimi CLI review on `kimi-code/kimi-for-coding` at verified high effort found no blocking defects.
- One independent GPT-6.2 Sol medium review caught the active Film state for Highlights, header clearance on short desktops, and a rounded playback threshold. The same reviewer confirmed the fixes.

## Re-pointed 390 × 844 assertion

The opening-view assertion now checks that the reel card header and the start of the portrait player are visible. Both meet at y=694.1. It previously checked the first game player and 31-point line in that view. The harness now scrolls exactly one viewport and checks that the first game card and “Kayden scored 31 points.” are both reachable there. The card starts at y=419.1 and the scoring line ends at y=696.9 after that scroll. Name, GPA and Watch Film checks still run at all four widths.
