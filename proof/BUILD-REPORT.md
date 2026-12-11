# Kayden Merricks recruiting site

Static, local preview in its own Git repository on `main`. The preview was built from the eight-page spec and the build brief. The Gaston page was fetched and inspected for structure. The final copy update follows `inputs/COPY.md` with fact citations checked against `inputs/SOURCE-MAP.md`. The approved short title, description, complete film captions and records, and contact copy replace the earlier wording. Builder notes are excluded from the rendered page. This visual pass keeps the approved wording and gives the featured film more room, shortens the desktop hero, compacts Academics, and enlarges the contact call to action.

Run `npm ci`, `npm run build`, and `npm run preview` from the site directory. The default preview origin is `http://localhost:4321/`.

## Stack and file map

- Astro 7.5.0 static output, plain CSS, Motion 15.0.2, and self-hosted Barlow Condensed 800 and Inter. The bundled JavaScript is 5,365 bytes gzipped.
- `src/content/site.json` contains the editable facts, copy, labels, links, optional data, and preview flag. `src/content/present.mjs` provides the shared presence check.
- `src/pages/index.astro` renders the nine section slots, conditional navigation, social metadata, and structured data. `src/components/` holds the film facade, icons, and optional detail rows.
- `src/styles/site.css` owns layout, focus, taps and palette. `src/scripts.ts` handles click-initiated embeds, optional analytics events, active section navigation, and reduced-motion-aware entrances.
- `src/assets/film/` holds the three local 16:9 source crops. The semifinal uses the 640 × 480 `sddefault` thumbnail because `maxresdefault` returned 404. Columbia and Buchholz use the available 1280 × 720 `maxresdefault` images, with their side bars cropped out. Astro emits nine responsive WebP variants across the three images. The hero poster loads eagerly and the game posters load lazily. `public/share.png` is the 1200 × 630 typographic share image.
- `scripts/preview-config.mjs` generates `public/robots.txt` and `vercel.json` from the content flag before the Astro build. The same flag controls the robots meta tag. `docs/CONTENT.md` maps the editable fields.

Empty values suppress vitals cells, individual details, and complete sections where applicable. Highlights, Schedule, About, Photos, season averages, measurables, character details, and private contacts are absent in the confirmed preview. The parent row requires a publishable phone number or email. Academics gains the combined heading only when character content is available. The fixture build enables the optional paths in an isolated copy including an optimized sample gallery image.

## Validation

- `npm run build` and `npm test` passed. The two Node tests cover the exact title and H1, absence of placeholder markers, matching navigation destinations, parseable JSON-LD, preview indexing controls, and the filled fixture path. Playwright separately checks film order.
- Playwright captured and I inspected all five requested screenshots. It measured zero horizontal overflow at 320 and 390 px, zero CLS at 320, 390 and 1440 px, and zero axe violations at 390 and 1440 px. Reduced motion showed full content with no running animations. With JavaScript disabled, the page and direct film link remained usable. The mobile player reserves 200 px before activation. [YouTube embedded player requirements](https://developers.google.com/youtube/player_parameters)
- The featured player and all three game players loaded after activation. In the visual-pass run, the featured semifinal, semifinal card, and Buchholz video clocks advanced. Columbia stayed at 0:00, so the strict Playwright playback check exited nonzero after all local page checks passed. An earlier run verified advancement on the same Columbia embed URL. Every card has a direct YouTube link. See [the visual-pass browser run](browser-results.json).
- The three YouTube watch links and the supplied Hudl, Instagram, and X links returned HTTP 200. The mailto destination and anchor paths were checked in the local browser.
- The existing Kimi K3-256k high review verified the refreshed visual evidence. The existing GPT-6.2 Sol medium review cleared the navigation corrections. A focused final Chromium check also verified that Back restores Contact at the same desktop scroll position after clicking Academics.
- Browser measurements cover the 58.1% desktop featured column, responsive WebP delivery, the 60 px full-width mobile email button, scroll-aware navigation, 1.03× hover scale, keyboard focus fill, and 70 ms motion stagger. Self-grades are **UI A, UX A, Motion A**. See [SELF-GRADE.md](SELF-GRADE.md).

## Lighthouse mobile

| Performance | Accessibility | Best Practices | SEO | LCP | CLS | TBT |
| --- | --- | --- | --- | --- | --- | --- |
| 100 | 100 | 100 | 58 | 1.5 s | 0 | 0 ms |

Lighthouse 13.8.0 used its simulated mobile profile at 150 ms network RTT, 1,638 kbps throughput and 4× CPU slowdown. Preview `noindex` and an intermittent robots-fetch timeout lowered the final SEO score. The previous visual-pass run reached SEO 66, and the robots file returned HTTP 200 directly. See [the raw localhost report](lighthouse-mobile.json).

## Local scope

The default share metadata uses the local preview origin. An approved public origin is needed for a real social-card crawl. The host header is present in the static host configuration and was checked by the Node test. Deployment, remote header delivery, and a public social preview are outside this local build. The locked Astro dependency chain has four moderate advisory entries reported by npm audit. The generated site contains a static page and bundled client assets.
