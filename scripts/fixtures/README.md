# MaxPreps lane fixtures

All fixtures in this directory are **explicitly synthetic**. They are
evidence-bounded: every markup pattern mirrors the structure verified on the
live public MaxPreps pages on 2026-12-11 (Quick Stats table, Stat Leader
rankings table, team record header, schedule table rows with
`DateTimeCell`/`hat`/`name`/`result`/`score` cells), but every name, opponent,
score, stat, rank, and date is invented for tests. They are not captured
provider responses and must not be treated as real data.

- `athlete.synthetic.html` — App Router athlete page subset (quick stats + leader rankings).
- `schedule.synthetic.html` — App Router schedule page subset (record header + game rows).
- `pages-router.synthetic.html` — Pages Router HTML carrying a `__NEXT_DATA__`
  script with buildId `test-build-001`.
- `legacy-athlete.synthetic.json` / `legacy-schedule.synthetic.json` —
  explicitly synthetic `/_next/data/<buildId>/...` pageProps responses for the
  legacy route. This provider shape is **not** live-verified; it exists only to
  pin the strict legacy mapper.
- `lastgood.synthetic.json` — a prior enriched snapshot used to test
  reconciliation (label/venue/postseason preservation, upcoming→played
  transitions, rank carry-over) and fallback behavior.
