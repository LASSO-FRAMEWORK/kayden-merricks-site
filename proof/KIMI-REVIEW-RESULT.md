# KIMI REVIEW RESULT — Kayden Merricks recruiting site (preview)

Reviewer: Kimi (independent model family). Read-only review; nothing in `./site` was modified.
Method: `npm ci && npm run build && npm test` (build green, 2/2 tests green), full read of `src/content/site.json`, every component, `src/scripts.ts`, `src/styles/site.css`, the test suite, config, and proof assets; line-by-line diff of rendered `dist/index.html` against the BRIEF.md hard-facts list and `inputs/COPY.md`; visual inspection of all five proof screenshots plus `share.png`; live preview fetched with curl.

Live preview `https://kayden-merricks-site.vercel.app` serves HTML byte-identical to the local `dist/index.html`, with `X-Robots-Tag: noindex, nofollow` on the page and on `share.png`, and `robots.txt` = `Disallow: /`.

## Blockers

None. Zero facts outside the allowed list, zero placeholders/TO SUPPLY/TBD/lorem/coming-soon, zero invented numbers, zero other players named in page copy. (The name "Evan McCumber" appears only inside YouTube's own player chrome after a video is opened — third-party iframe content from the source upload, not page copy. Opponent school names and the 79–68 score appear only inside the authentic YouTube thumbnail images the brief mandates.)

## Findings per checklist item

1. Build & tests — PASS. `npm ci`, `npm run build`, `npm test` all green; test suite covers placeholder markers, exact title/H1, noindex triple control, mailto, nav-anchor integrity, JSON-LD parse, and a filled-fixture build.
2. Section structure & nav labels/order — PASS. Rendered sections: #top hero, #film, #stats, #academics, #contact; Highlights/Schedule/About/Photos correctly auto-hidden with their nav items. Nav order Film | Stats | Academics (+ pinned Contact) preserves the spec's relative order. No hamburger; mobile shows wordmark, scrollable nav row, pinned Contact ≥44px.
3. Hero lines exactly as spec — PASS. H1 "Kayden Merricks" (one H1, `index.astro:114`); profile line `5'11" PG | Class of 2027 | P.K. Yonge (PKY), Gainesville, FL` exact; stat line `2025 SIAA State Champ & Tournament MVP • 4.2 GPA` exact; intro matches COPY.md word for word; scouting summary hidden (empty).
4. Hero viewport height — **FAIL (minor, deliberate)**. BRIEF.md hero spec requires "min 88svh desktop"; `src/styles/site.css:209` sets `.hero-inner { min-height: 74svh }`. Even adding the ~69px sticky header the hero lands ~82svh. BUILD-REPORT documents the shortening as an intentional visual-pass choice (next-section peek), and it looks good, but it deviates from a written requirement with no recorded owner sign-off. Fix: change `74svh` to `88svh` (one line) or get the owner's explicit approval of the shorter hero.
5. Vitals — PASS. Position PG (Point Guard), Height 5'11", GPA 4.2; weight/wingspan/jersey cells hidden; driven by the shared `has()` helper (`present.mjs`).
6. Two always-visible buttons — PASS. Watch Film → `#film` (correctly `#film`, not `#highlights`, since no reel exists) and Contact → `#contact`, visible above the fold at 390×844 (screenshot-verified).
7. Hudl/IG/X links — PASS. Correct confirmed URLs in hero icons (inline SVG, aria-labels, `rel="noopener"`), film section, stats hub link, contact rows, and footer bar.
8. Film list order and labels — PASS. Semifinal (31 points) first and featured in the hero, then Columbia 62-52 (4-0), then Buchholz 62-42 (6-1); labels match COPY.md verbatim; records phrased exactly as the spec gives them; "(MaxPreps)" sourcing inline; "More film on Hudl" present; jersey lines hidden until supplied; no Eugene Hall / Levi Hyatt anywhere.
9. Contact block — PASS with one noted deviation. Name line, large mailto Email Kayden button (60px, full-width on mobile), Email/Hudl/Instagram/X rows, coach line — all match COPY.md. Deviation: the spec/COPY.md parent line "Parent: Sherman Merricks" is suppressed because the row is gated on a publishable phone/email (`index.astro:32-33`); the name itself is spec-confirmed and COPY-approved. Privacy-conservative and documented in BUILD-REPORT; owner decision whether to show the name now.
10. Footer bar — PASS. Slim bar on every view: Email (mailto) + Hudl + Instagram + X.
11. Title exact — PASS per approved copy, conflict flagged. Page title is COPY.md's approved `Kayden Merricks | 5'11" PG, Class of 2027 | PKY Basketball`; COPY.md explicitly drops ", Gainesville FL" from the spec's literal title with a 60-character rationale. The page matches the approved copy word for word; Gainesville, FL remains in the hero, meta description, contact block, and JSON-LD.
12. Meta description — PASS, matches COPY.md verbatim and names all required facts.
13. One H1 / name in first paragraph — PASS. Exactly one H1; first `<p>` opens "Kayden Merricks plays varsity basketball…".
14. noindex triple control — PASS. `<meta name="robots" content="noindex, nofollow">` (`index.astro:68`), `public/robots.txt` Disallow: /, `vercel.json` `X-Robots-Tag` on `/(.*)` — all three driven by the single `preview` flag via `scripts/preview-config.mjs`; verified live on the deployed URL.
15. OG + Twitter card — PASS. summary_large_image, absolute og:image to a committed 1200×630 typographic PNG (navy + accent, facts only, no person — visually inspected), `ogImage` override supported.
16. JSON-LD — PASS. Parses; Person with memberOf SportsTeam exactly "P.K. Yonge (PKY) Varsity Basketball", sport Basketball, Gainesville FL, award = the one confirmed honor, sameAs = the three confirmed profiles, confirmed email. Facts-only.
17. No autoplay with sound — PASS. Zero iframes in the shipped HTML; click-to-play facade swaps in a youtube-nocookie iframe with `autoplay=1` only on user tap (`scripts.ts:4-21`); fallback opens YouTube in a new tab without JS.
18. Film one tap from top — PASS. Featured facade plays directly in the hero; Watch Film button jumps to #film.
19. mailto everywhere / tel only when supplied — PASS. mailto:Kayden03lee@icloud.com in contact (twice), footer, and request-access path; zero `tel:` links (none supplied) — test asserts both.
20. Empty-data auto-hide — PASS. Single `has()` helper gates every field/row/section/nav item; the fixture test fills a test-only copy and asserts all hidden sections/rows appear (and that the real site.json is untouched).
21. Reduced motion — PASS. All JS entrances gated on `prefers-reduced-motion: no-preference` with live re-evaluation; smooth scroll gated in the same media query; no `opacity: 0` anywhere in CSS — content is fully visible with JS disabled (facade links still work).
22. Motion package usage — PASS. `motion` (`inView`, `stagger`, `animate` from `motion/mini`), transform/opacity only, starts near-visible (opacity ≥ .86, translateY ≤ 10px), durations ≤ 400ms with ≤ 280ms stagger — total under ~600ms; hero text and film never delayed.
23. Performance — PASS. Single JS bundle 13.4KB raw / 5.4KB gz (budget ~25KB gz); responsive local WebP posters, hero poster eager + fetchpriority=high + explicit dimensions (CLS 0), everything below lazy; iframes only on click; Lighthouse mobile 100 Perf / 100 A11y / 100 BP, LCP 1.5s, TBT 0ms. SEO 58 is the expected noindex penalty. Minor nit: `<link rel="preconnect" href="https://i.ytimg.com">` (`index.astro:88`) is now unused since posters are local assets — harmless, removable. npm audit reports 4 moderate advisories in the locked dev chain (no runtime deps ship).
24. Accessibility — PASS. axe-core zero violations at 390 and 1440 (proof/browser-results.json); accent-on-navy and muted-on-paper pairs pass AA; focus-visible rings in accent on links and iframes; tap targets 44–60px; poster alt text present; skip link; aria-current section tracking; `:active` scale .98 with reduced-motion gating.
25. Visual bar (screenshots) — PASS. Editorial condensed display type with a strong two-line name silhouette; exactly ONE accent (gold #f2ce77) on deep navy; film-first hero with the featured card dominant on desktop and above-the-fold vitals/buttons at 390; consistent spacing rhythm, hairline rules, light paper sections for reading vs dark film sections; hover/focus/pressed states polished; nothing broken or empty in any of the five screenshots.
26. COPY.md word-for-word — PASS. Every rendered string traced to COPY.md; no [TO SUPPLY], no parenthetical builder notes (the test regex-blocks eight builder-note phrasings). The only COPY.md content not rendered is the parent name (item 9).

## Grades

- UI: A- — genuinely high-end editorial look; docked for shipping a 74svh desktop hero against the written 88svh minimum.
- UX: A — film in one tap from the top, contact always reachable, active-section nav, thumb-sized targets, graceful no-JS fallback.
- Motion: A — disciplined, gated, cheap, and invisible to reduced-motion users.
- Copy: A — matches the approved copy verbatim; third-person, coach-facing, zero hype adjectives, zero unconfirmed claims.
- Facts/Compliance: A — zero blockers; every number and name on the page is in the allowed fact list.
- Tech/SEO/Perf: A- — excellent budgets and the full noindex/OG/JSON-LD stack; docked for the spec-vs-COPY title divergence (approved, but a divergence) and an unused preconnect.

One FAIL stands (hero height, item 4); the rule "an A requires zero blockers and no FAIL" caps the overall grade. Fixing that one line — or documenting owner approval of the shorter hero — makes this an A.

GRADE: B+
