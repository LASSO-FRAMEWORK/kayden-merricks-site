# Copy changes, round 3 (for Donald)

Branch `preview/fable-r3-20261211`, compared with round 2 at `2eed50a`.

**No sentence, number, label, heading, button or link text that a coach reads on the page was changed.** Every visible string in `src/content/site.json` reads exactly as it did in round 2: the name, the profile line, the achievement line, the intro sentence, the three film titles, the three result lines, the three stat lines, the awards block, the three points tiles with their source credits, the trend sentence, Academics, the whole Contact block and the footer.

Four small things did change around the new images. They are listed so nothing is a surprise.

| Where | Round 2 | Round 3 | Why |
|---|---|---|---|
| Hero portrait alt text (read by screen readers, not shown) | "Kayden Merricks in his P.K. Yonge basketball uniform" | "Kayden Merricks in his Blue Wave jersey holding a basketball" | New portrait. Wording is ECHO's from IMPLEMENT.md section 2a. No jersey number. |
| Film cover alt text, all three cards (not shown) | "YouTube thumbnail for the SIAA State Championship semi-final" / "…the Columbia Tigers game" / "…the Buchholz Bobcats game" | "Kayden Merricks in his Blue Wave jersey holding a basketball" on each | The covers are now ECHO's custom covers, not YouTube thumbnails. Wording is ECHO's from IMPLEMENT.md section 3b. No jersey number. |
| Film 1 cover label | The site drew the words "SIAA SEMIFINAL" over a typographic cover, and the play control's spoken name began "SIAA SEMIFINAL — Play …" | The site draws no label. The play control's spoken name is "Play SIAA State Championship Semifinal, last season" | ECHO's cover image already carries its own small label, so a second one would have doubled it. |
| Lettering inside ECHO's approved images | none | Cover 1: "SIAA SEMIFINAL". Cover 2: "vs Columbia Tigers". Cover 3: "at Buchholz Bobcats". Share image: "KAYDEN MERRICKS", "5'11" PG \| Class of 2027 \| P.K. Yonge (PKY), Gainesville, FL", "2025 SIAA State Champ & Tournament MVP • 4.2 GPA", "FULL GAME FILM" | These words are part of the image files Blake approved. They repeat text already on the page. Round 3 did not edit the images. |

Removed from `site.json` because nothing uses them any more (neither was ever shown on the page): `hero.shareProfile` (it fed the old generated share image) and `hero.poster`.

## Things to know

- **Jersey number.** No jersey number is written anywhere: not in a heading, alt text, meta tag, caption or `og:image:alt`. The number on his jersey is visible inside the photos themselves (portrait, covers, share image). ECHO flagged that the number still needs the family's confirmation before it goes into any text.
- **"Blue Wave"** appears only in alt text and comes from the lettering on his jersey in the supplied photos, per ECHO's handoff.
- **Semifinal season label.** Still "last season", pending your ruling from round 2 (COPY.md and the spec say "last season"; the YouTube title says "2026 SIAA Semi Finals").
- **Family-owed content** is still hidden: About, Character, coach quote, jersey number, highlight reel, parent and coach contacts, season averages, measurables, schedule and photo gallery.
