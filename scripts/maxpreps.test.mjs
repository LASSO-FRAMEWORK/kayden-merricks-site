// Unit tests for the MaxPreps data lane. Fully isolated: every sample is a
// synthetic fixture from scripts/fixtures/ (see that directory's README);
// no live network dependency. The committed src/content/maxpreps.json is only
// read for validation, never written.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import committedBaseline from '../src/content/maxpreps.json' with { type: 'json' };
import {
  ATHLETE_URL,
  SCHEDULE_URL,
  probeNextData,
  parseAthlete,
  parseSchedule,
  buildSnapshot,
  validateSnapshot,
  fallbackSnapshot,
  fetchSnapshot,
  refresh,
} from './maxpreps-refresh.mjs';
import maxPrepsFunction from '../api/maxpreps.js';

const { fetch: handler } = maxPrepsFunction;
const FIXTURES = new URL('./fixtures/', import.meta.url);
const readFixture = (name) => readFile(new URL(name, FIXTURES), 'utf8');
const readJsonFixture = async (name) => JSON.parse(await readFixture(name));

const NOW = new Date('2026-12-11T12:00:00Z');
const LEGACY_ATHLETE_DATA_URL =
  'https://www.maxpreps.com/_next/data/test-build-001/fl/gainesville/pk-yonge-blue-wave/athletes/kayden-merricks.json?careerid=t5p0jto41g133';
const LEGACY_SCHEDULE_DATA_URL =
  'https://www.maxpreps.com/_next/data/test-build-001/fl/gainesville/pk-yonge-blue-wave/basketball/schedule.json';

function stubFetch(map) {
  return async (url) => {
    const body = map[url];
    if (body instanceof Error) throw body;
    if (typeof body !== 'string') {
      return { ok: false, status: 503, text: async () => '' };
    }
    return { ok: true, status: 200, text: async () => body };
  };
}

async function appRouterFetch() {
  const [athlete, schedule] = await Promise.all([
    readFixture('athlete.synthetic.html'),
    readFixture('schedule.synthetic.html'),
  ]);
  return stubFetch({ [ATHLETE_URL]: athlete, [SCHEDULE_URL]: schedule });
}

async function legacyFetch(overrides = {}) {
  const [pagesHtml, athleteJson, scheduleJson] = await Promise.all([
    readFixture('pages-router.synthetic.html'),
    readFixture('legacy-athlete.synthetic.json'),
    readFixture('legacy-schedule.synthetic.json'),
  ]);
  return stubFetch({
    [ATHLETE_URL]: pagesHtml,
    [SCHEDULE_URL]: pagesHtml,
    [LEGACY_ATHLETE_DATA_URL]: athleteJson,
    [LEGACY_SCHEDULE_DATA_URL]: scheduleJson,
    ...overrides,
  });
}

test('bundled snapshot passes read-only validation before or after refresh', () => {
  assert.doesNotThrow(() => validateSnapshot(committedBaseline));
  assert.ok(committedBaseline.asOf >= '2026-12-10', 'the snapshot must be at least as recent as the PDF baseline');
});

test('probeNextData parses buildId from the actual __NEXT_DATA__ script JSON', async () => {
  const pagesHtml = await readFixture('pages-router.synthetic.html');
  const probe = probeNextData(pagesHtml);
  assert.equal(probe.buildId, 'test-build-001');
  assert.equal(probe.reason, 'pages-router-next-data');

  const appRouter = await readFixture('athlete.synthetic.html');
  const probe2 = probeNextData(appRouter);
  assert.equal(probe2.buildId, null);
  assert.equal(probe2.isAppRouterFlight, true);
  assert.equal(probe2.reason, 'app-router-flight-no-buildid');

  const broken = '<script id="__NEXT_DATA__" type="application/json">{not json</script>';
  assert.equal(probeNextData(broken).buildId, null, 'unparseable script yields no buildId');
});

test('parseAthlete maps quick stats, points per 32, and rankings', async () => {
  const html = await readFixture('athlete.synthetic.html');
  const { stats, rankings, seasonStartYear } = parseAthlete(html);
  assert.deepEqual(stats, {
    gamesPlayed: 4,
    ppg: 20.5,
    apg: 4.5,
    rpg: 5.5,
    spg: 2.0,
    bpg: 1.0,
    pointsPer32: 22.0,
  });
  assert.deepEqual(rankings, { national: 100, state: 20, division: 5, district: 2 });
  assert.equal(seasonStartYear, 2026);
});

test('App Router parsers are gated on the marker and verified 2026-27 structures', async () => {
  const athlete = await readFixture('athlete.synthetic.html');
  assert.throws(
    () => parseAthlete(athlete.replace('self.__next_f', 'self.__nope_f')),
    /App Router marker/,
  );
  assert.throws(
    () => parseAthlete(athlete.replace('2026-27 season', 'unknown season')),
    /caption/,
  );
  const schedule = await readFixture('schedule.synthetic.html');
  assert.throws(
    () => parseSchedule(schedule.replace('<div class="stat-label">Overall</div>', '<div>'),
      { seasonStartYear: 2026 }),
    /record header/,
  );
  assert.throws(
    () => parseSchedule('<html><body>nothing</body></html>', { seasonStartYear: 2026 }),
    /marker/,
  );
});

test('parseSchedule normalizes rows, ISO dates, results, and verifies counts', async () => {
  const html = await readFixture('schedule.synthetic.html');
  const { played, upcoming, teamRecord, seasonStartYear } = parseSchedule(html, {
    seasonStartYear: 2026,
  });
  assert.equal(seasonStartYear, 2026);
  assert.deepEqual(teamRecord, { wins: 3, losses: 1 });
  assert.equal(played.length, 4);
  assert.equal(upcoming.length, 3);
  assert.deepEqual(played[0], {
    date: '2026-11-10',
    opponent: 'Alpha Academy',
    homeAway: 'home',
    result: 'W 50-40',
  });
  assert.equal(played[1].result, 'L 60-55');
  const zeta = upcoming.find((g) => g.opponent === 'Zeta Academy');
  assert.equal(zeta.date, '2027-01-05');
  const tba = upcoming.find((g) => g.opponent === 'TBA');
  assert.equal(tba.note, 'Winter Classic');
  // Record header disagreeing with parsed rows rejects the page.
  const tampered = html.replace('<div class="data">3-1</div>', '<div class="data">9-0</div>');
  assert.throws(() => parseSchedule(tampered, { seasonStartYear: 2026 }), /disagrees/);
});

test('App Router run reconciles enrichment: labels, venues, transitions, postseason', async () => {
  const lastGood = await readJsonFixture('lastgood.synthetic.json');
  const fetchImpl = await appRouterFetch();
  const { snapshot, fresh, report } = await fetchSnapshot(lastGood, { fetchImpl, now: NOW });

  assert.equal(fresh, true);
  assert.equal(report.route, 'app-router-html');
  assert.equal(report.pages.athlete.status, 200);
  assert.equal(report.pages.athlete.reason, 'app-router-flight-no-buildid');
  assert.equal(report.nextDataAttempts.length, 0, 'no guessed build IDs');

  assert.equal(snapshot.asOf, '2026-12-11');
  assert.equal(snapshot.stats.ppg, 20.5);
  assert.equal(snapshot.stats.pointsPer32, 22.0);
  assert.deepEqual(snapshot.stats.rankings, { national: 100, state: 20, division: 5, district: 2 });
  assert.deepEqual(
    { wins: snapshot.stats.wins, losses: snapshot.stats.losses },
    { wins: 3, losses: 1 },
  );

  const playedBy = (date) => snapshot.schedule.played.find((g) => g.date === date);
  const upcomingBy = (date) => snapshot.schedule.upcoming.find((g) => g.date === date);
  // Matched identity: exact published label kept, score updated from source.
  assert.equal(playedBy('2026-11-10').opponent, 'vs Alpha Academy (home)');
  assert.equal(playedBy('2026-11-10').result, 'W 50-40');
  assert.equal(playedBy('2026-11-12').opponent, '@ Beta High');
  assert.equal(playedBy('2026-11-12').result, 'L 60-55');
  // Upcoming -> played transitions keep the enriched label.
  assert.equal(playedBy('2026-11-14').opponent, 'vs Gamma School (Tip-Off Classic)');
  assert.equal(playedBy('2026-11-14').result, 'W 70-66');
  assert.equal('when' in playedBy('2026-11-14'), false);
  assert.equal(playedBy('2026-11-18').opponent, '@ Delta Prep, Rivalry Night');
  // Venue prefix in `when` retained, time updated from source.
  assert.equal(upcomingBy('2026-12-01').opponent, 'vs Epsilon High (home)');
  assert.equal(upcomingBy('2026-12-01').when, 'Main Gym, 7:00pm');
  // Provider TBA keeps the baseline event label and venue.
  assert.equal(upcomingBy('2026-12-28').opponent, 'Holiday Tournament');
  assert.equal(upcomingBy('2026-12-28').when, 'Neutral Site Arena, TBA');
  assert.equal(snapshot.schedule.postseason, 'Synthetic postseason note.');
  assert.doesNotThrow(() => validateSnapshot(snapshot));
});

test('unambiguous different non-TBA opponent: official identity wins, date kept', async () => {
  const lastGood = await readJsonFixture('lastgood.synthetic.json');
  lastGood.schedule.upcoming = lastGood.schedule.upcoming.map((g) =>
    g.date === '2027-01-05' ? { date: '2027-01-05', opponent: 'Omega Prep', when: '8:00pm' } : g,
  );
  const athlete = parseAthlete(await readFixture('athlete.synthetic.html'));
  const schedule = parseSchedule(await readFixture('schedule.synthetic.html'), {
    seasonStartYear: athlete.seasonStartYear,
  });
  const snapshot = buildSnapshot({ athlete, schedule }, lastGood, { now: NOW });
  const row = snapshot.schedule.upcoming.find((g) => g.date === '2027-01-05');
  assert.equal(row.opponent, '@ Zeta Academy');
  assert.equal(row.when, '7:30pm');
});

test('incomplete provider run is rejected, exact last-good returned', async () => {
  const lastGood = await readJsonFixture('lastgood.synthetic.json');
  const zetaRow = `<tr class=""><td><a class="DateTimeOrLiveLink__StyledDateTimeCell" href="/game/g"><span>1/5</span><span>7:30pm</span></a></td>
<td><a class="OpponentLink__StyledOpponent" href="/zeta"><span class="hat">@</span><span class="name">Zeta Academy</span></a></td>
<td><div></div></td></tr>`;
  const scheduleHtml = (await readFixture('schedule.synthetic.html')).replace(zetaRow, '');
  const fetchImpl = stubFetch({
    [ATHLETE_URL]: await readFixture('athlete.synthetic.html'),
    [SCHEDULE_URL]: scheduleHtml,
  });
  const { snapshot, fresh, report } = await fetchSnapshot(lastGood, { fetchImpl, now: NOW });
  assert.equal(fresh, false);
  assert.equal(report.fallbackUsed, true);
  assert.match(report.errors.join(' '), /incomplete provider run/);
  assert.deepEqual(snapshot, lastGood, 'exact supplied last-good object, all fields preserved');
});

test('verified played result may never regress to unplayed', async () => {
  const lastGood = await readJsonFixture('lastgood.synthetic.json');
  let scheduleHtml = await readFixture('schedule.synthetic.html');
  scheduleHtml = scheduleHtml
    .replace('<div class="data">3-1</div>', '<div class="data">3-0</div>')
    .replace(
      '<td><a href="/game/b"><div><span class="result L">L</span> <span class="score">60-55</span></div></a></td>',
      '<td><div></div></td>',
    );
  const fetchImpl = stubFetch({
    [ATHLETE_URL]: await readFixture('athlete.synthetic.html'),
    [SCHEDULE_URL]: scheduleHtml,
  });
  const { snapshot, fresh, report } = await fetchSnapshot(lastGood, { fetchImpl, now: NOW });
  assert.equal(fresh, false);
  assert.match(report.errors.join(' '), /lost its result/);
  assert.deepEqual(snapshot, lastGood);
});

test('legacy Pages Router route maps strict synthetic pageProps', async () => {
  const lastGood = await readJsonFixture('lastgood.synthetic.json');
  const fetchImpl = await legacyFetch();
  const { snapshot, fresh, report } = await fetchSnapshot(lastGood, { fetchImpl, now: NOW });
  assert.equal(fresh, true);
  assert.equal(report.route, 'pages-router-next-data');
  assert.equal(report.nextDataAttempts.length, 2);
  assert.deepEqual(
    report.nextDataAttempts.map((a) => a.status),
    [200, 200],
  );
  assert.equal(snapshot.stats.ppg, 20.5);
  assert.equal(snapshot.stats.pointsPer32, 22.0);
  assert.deepEqual(snapshot.stats.rankings, { national: 100, state: 20, division: 5, district: 2 });
  assert.equal(snapshot.schedule.played.length, 4);
  assert.equal(snapshot.schedule.upcoming.length, 3);
  assert.equal(snapshot.schedule.postseason, 'Synthetic postseason note.');
  assert.doesNotThrow(() => validateSnapshot(snapshot));
});

test('legacy JSON rejects partial numbers and dates from another season', async () => {
  const lastGood = await readJsonFixture('lastgood.synthetic.json');
  const athlete = await readJsonFixture('legacy-athlete.synthetic.json');
  const schedule = await readJsonFixture('legacy-schedule.synthetic.json');
  for (const payload of [
    { ...athlete, pageProps: { athlete: { ...athlete.pageProps.athlete, seasonYear: 2025 } } },
    { pageProps: { athlete: { ...athlete.pageProps.athlete, stats: { ...athlete.pageProps.athlete.stats, ppg: '20.5bogus' } } } },
  ]) {
    const fetchImpl = await legacyFetch({ [LEGACY_ATHLETE_DATA_URL]: JSON.stringify(payload) });
    assert.equal((await fetchSnapshot(lastGood, { fetchImpl, now: NOW })).fresh, false);
  }
  schedule.pageProps.games[0].date = '2025-11-10';
  const fetchImpl = await legacyFetch({ [LEGACY_SCHEDULE_DATA_URL]: JSON.stringify(schedule) });
  assert.equal((await fetchSnapshot(lastGood, { fetchImpl, now: NOW })).fresh, false);
});

test('legacy route failure falls back and never continues with HTML', async () => {
  const lastGood = await readJsonFixture('lastgood.synthetic.json');
  for (const [name, overrides, expectStatus] of [
    ['invalid JSON', { [LEGACY_ATHLETE_DATA_URL]: '<html>not json</html>' }, 200],
    ['HTTP error', { [LEGACY_SCHEDULE_DATA_URL]: undefined }, 503],
    [
      'nonmatching fields',
      { [LEGACY_ATHLETE_DATA_URL]: JSON.stringify({ pageProps: { athlete: { seasonYear: 2026, stats: {} } } }) },
      200,
    ],
  ]) {
    const fetchImpl = await legacyFetch(overrides);
    const { snapshot, fresh, report } = await fetchSnapshot(lastGood, { fetchImpl, now: NOW });
    assert.equal(fresh, false, name);
    assert.equal(report.route, 'pages-router-next-data', name);
    assert.equal(report.fallbackUsed, true, name);
    assert.deepEqual(snapshot, lastGood, name);
    assert.ok(
      report.nextDataAttempts.some((a) => a.status === expectStatus),
      `${name}: attempt status ${expectStatus} recorded`,
    );
  }
});

test('fallback returns the exact last-good object or null, never invented values', async () => {
  const lastGood = await readJsonFixture('lastgood.synthetic.json');
  assert.equal(fallbackSnapshot(lastGood), lastGood);
  assert.equal(fallbackSnapshot(null), null);
  assert.equal(fallbackSnapshot({ asOf: 'nonsense' }), null);

  const fetchImpl = stubFetch({ [ATHLETE_URL]: new Error('down') });
  const { snapshot, fresh, report } = await fetchSnapshot(lastGood, { fetchImpl, now: NOW });
  assert.equal(fresh, false);
  assert.deepEqual(snapshot, lastGood);
  // Probe statuses are kept in the report even though the fetch failed.
  assert.equal(report.pages.athlete.status, 'error');
  assert.match(report.pages.athlete.error, /down/);

  const none = await fetchSnapshot(null, { fetchImpl, now: NOW });
  assert.equal(none.snapshot, null);
  assert.equal(none.fresh, false);
});

test('validateSnapshot enforces realistic ranges and GP <= team games', () => {
  const base = {
    asOf: '2026-12-11',
    source: ATHLETE_URL,
    stats: { ppg: 10, apg: 2, rpg: 3, spg: 1, bpg: 0, pointsPer32: 12.0, gamesPlayed: 1, wins: 1, losses: 0 },
    schedule: {
      played: [{ date: '2026-11-10', opponent: 'vs Alpha', result: 'W 50-40' }],
      upcoming: [{ date: '2026-12-01', opponent: '@ Beta', when: '7pm' }],
      postseason: '',
    },
  };
  assert.doesNotThrow(() => validateSnapshot(structuredClone(base)));
  const missedGame = structuredClone(base);
  missedGame.stats.gamesPlayed = 0; // player missed the only team game
  assert.doesNotThrow(() => validateSnapshot(missedGame));
  const bad = (mutate, pattern) => {
    const snap = structuredClone(base);
    mutate(snap);
    assert.throws(() => validateSnapshot(snap), pattern);
  };
  bad((s) => (s.stats.ppg = -1), /ppg/);
  bad((s) => (s.stats.ppg = 95), /ppg/);
  bad((s) => (s.stats.apg = Number.NaN), /apg/);
  bad((s) => (s.stats.gamesPlayed = 2), /gamesPlayed/);
  bad((s) => (s.asOf = '12/11/2026'), /asOf/);
  bad((s) => (s.schedule.played[0].result = 'Won 50-40'), /result/);
  bad((s) => (s.schedule.played[0].result = 'W 40-50'), /direction/);
  bad((s) => (s.schedule.played[0].result = 'W 50-50'), /direction/);
  bad((s) => (s.schedule = { played: [], upcoming: [], postseason: '' }), /empty/);
  bad((s) => (s.stats.wins = 5), /record/);
  bad((s) => (s.stats.rankings = { state: -4 }), /rankings/);
  bad((s) => delete s.stats.pointsPer32, /pointsPer32/);
});

test('season markers are verified independently on both pages', async () => {
  const schedule = await readFixture('schedule.synthetic.html');
  // Schedule's own marker is read even when the athlete year is supplied...
  const parsed = parseSchedule(schedule, { seasonStartYear: 2026 });
  assert.equal(parsed.seasonStartYear, 2026);
  // ...and works alone; both must agree, and a missing marker fails.
  assert.equal(parseSchedule(schedule).seasonStartYear, 2026);
  assert.throws(
    () => parseSchedule(schedule.replace('<div class="year">26-27</div>', ''), { seasonStartYear: 2026 }),
    /season year marker/,
  );
  assert.throws(
    () => parseSchedule(schedule.replace('<div class="year">26-27</div>', '<div class="year">25-26</div>'), { seasonStartYear: 2026 }),
    /season year mismatch/,
  );
  const athlete = await readFixture('athlete.synthetic.html');
  assert.throws(() => parseAthlete(athlete.replace('2026-27 season', 'offseason')), /caption/);
});

test('stat values must be full decimal/integer tokens', async () => {
  const athlete = await readFixture('athlete.synthetic.html');
  assert.throws(
    () => parseAthlete(athlete.replace('<td>Points Per Game</td><td>20.5</td>', '<td>Points Per Game</td><td>20..5</td>')),
    /quick stat missing/,
  );
  assert.throws(
    () => parseAthlete(athlete.replace('<td>Games Played</td><td>4</td>', '<td>Games Played</td><td>4.5</td>')),
    /integer token/,
  );
  assert.throws(
    () => parseAthlete(athlete.replace('<div class="val">22.0</div><div class="name">Points Per 32</div>', '')),
    /points per 32 missing/,
  );
});

test('score direction is enforced on provider rows', async () => {
  const schedule = await readFixture('schedule.synthetic.html');
  assert.throws(
    () => parseSchedule(schedule.replace('<span class="score">50-40</span>', '<span class="score">40-50</span>'), { seasonStartYear: 2026 }),
    /direction/,
  );
  assert.throws(
    () => parseSchedule(schedule.replace('<span class="score">50-40</span>', '<span class="score">50-50</span>'), { seasonStartYear: 2026 }),
    /direction/,
  );
});

test('rankings come only from the current provider, never carried forward', async () => {
  const lastGood = await readJsonFixture('lastgood.synthetic.json');
  const athlete = parseAthlete(await readFixture('athlete.synthetic.html'));
  const schedule = parseSchedule(await readFixture('schedule.synthetic.html'), {
    seasonStartYear: athlete.seasonStartYear,
  });
  const snapshot = buildSnapshot({ athlete: { ...athlete, rankings: {} }, schedule }, lastGood, { now: NOW });
  assert.equal('rankings' in snapshot.stats, false, 'stale baseline ranks must not leak into a fresh date');
});

test('threesMade is preserved from last-good when a successful scrape supplies none', async () => {
  const lastGood = await readJsonFixture('lastgood.synthetic.json');
  lastGood.stats.threesMade = 23;
  const fetchImpl = await appRouterFetch();
  const { snapshot, fresh } = await fetchSnapshot(lastGood, { fetchImpl, now: NOW });
  assert.equal(fresh, true);
  assert.equal(snapshot.stats.threesMade, 23, 'hand-supplied count survives a successful refresh');
  assert.doesNotThrow(() => validateSnapshot(snapshot));
});

test('provider home/away overrides baseline label prefix, dropping contradictory (home)', async () => {
  const lastGood = await readJsonFixture('lastgood.synthetic.json');
  let scheduleHtml = await readFixture('schedule.synthetic.html');
  scheduleHtml = scheduleHtml
    .replace('<span class="hat">vs</span><span class="name">Alpha Academy</span>', '<span class="hat">@</span><span class="name">Alpha Academy</span>')
    .replace('<span class="hat">@</span><span class="name">Beta High</span>', '<span class="hat">vs</span><span class="name">Beta High</span>');
  const athlete = parseAthlete(await readFixture('athlete.synthetic.html'));
  const schedule = parseSchedule(scheduleHtml, { seasonStartYear: athlete.seasonStartYear });
  const snapshot = buildSnapshot({ athlete, schedule }, lastGood, { now: NOW });
  const alpha = snapshot.schedule.played.find((g) => g.date === '2026-11-10');
  assert.equal(alpha.opponent, '@ Alpha Academy', 'prefix corrected and contradictory (home) removed');
  const beta = snapshot.schedule.played.find((g) => g.date === '2026-11-12');
  assert.equal(beta.opponent, 'vs Beta High');
});

test('unambiguous rescheduling by identical opponent and home/away', async () => {
  const lastGood = await readJsonFixture('lastgood.synthetic.json');
  lastGood.schedule.upcoming = lastGood.schedule.upcoming.map((g) =>
    g.date === '2026-12-01' ? { ...g, date: '2026-12-03' } : g,
  );
  const athlete = parseAthlete(await readFixture('athlete.synthetic.html'));
  const schedule = parseSchedule(await readFixture('schedule.synthetic.html'), {
    seasonStartYear: athlete.seasonStartYear,
  });
  const snapshot = buildSnapshot({ athlete, schedule }, lastGood, { now: NOW });
  const row = snapshot.schedule.upcoming.find((g) => g.opponent.includes('Epsilon'));
  assert.equal(row.date, '2026-12-01', 'rescheduled to the provider date');
  assert.equal(row.opponent, 'vs Epsilon High (home)', 'label and enrichment kept');
  assert.equal(row.when, 'Main Gym, 7:00pm', 'venue kept, time updated');

  const event = lastGood.schedule.upcoming.find(game => game.opponent.includes('Epsilon'));
  event.opponent = 'Synthetic Invitational';
  event.providerOpponent = 'Epsilon High';
  const eventSnapshot = buildSnapshot({ athlete, schedule }, lastGood, { now: NOW });
  assert.ok(eventSnapshot.schedule.upcoming.some(game => game.date === '2026-12-01' && game.opponent === 'Synthetic Invitational'));
});

test('ambiguous rescheduling candidates reject the run', async () => {
  const lastGood = await readJsonFixture('lastgood.synthetic.json');
  lastGood.schedule.upcoming = lastGood.schedule.upcoming.flatMap((g) =>
    g.date === '2026-12-01'
      ? [
          { ...g, date: '2026-12-03' },
          { date: '2026-12-05', opponent: 'vs Epsilon High (home)', when: '7:00pm' },
        ]
      : [g],
  );
  const athlete = parseAthlete(await readFixture('athlete.synthetic.html'));
  const schedule = parseSchedule(await readFixture('schedule.synthetic.html'), {
    seasonStartYear: athlete.seasonStartYear,
  });
  assert.throws(() => buildSnapshot({ athlete, schedule }, lastGood, { now: NOW }), /ambiguous/);
});

test('overlapping prebuilds: delayed older fetch never overwrites newer bytes', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'maxpreps-lock-'));
  const target = join(dir, 'maxpreps.json');
  try {
    const lastGood = await readJsonFixture('lastgood.synthetic.json');
    await writeFile(target, JSON.stringify(lastGood), 'utf8');
    const base = await appRouterFetch();
    const slowFetch = async (url) => {
      await new Promise((resolve) => setTimeout(resolve, 150));
      return base(url);
    };
    const newerBytes = JSON.stringify({ ...lastGood, asOf: '2026-12-11', writer: 'newer-prebuild' });
    const pending = refresh({
      fetchImpl: slowFetch,
      now: new Date('2026-12-10T12:00:00Z'),
      contentPath: target,
      env: {},
      log: () => {},
      errorLog: () => {},
    });
    await new Promise((resolve) => setTimeout(resolve, 50));
    await writeFile(target, newerBytes, 'utf8'); // a newer writer lands mid-fetch
    const res = await pending;
    assert.equal(res.wrote, false);
    assert.equal(res.conflict, true);
    assert.equal(await readFile(target, 'utf8'), newerBytes, 'newer bytes remain');
    assert.equal(
      await readFile(`${target}.lock`).catch(() => null),
      null,
      'lock released',
    );
    const leftovers = (await import('node:fs/promises'))
      .readdir(dir)
      .then((names) => names.filter((n) => n.includes('.tmp-')));
    assert.deepEqual(await leftovers, [], 'no stray temp files');
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test('refresh: skip env, atomic write, date-regression refusal, failure safety', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'maxpreps-'));
  const target = join(dir, 'maxpreps.json');
  const fetchImpl = await appRouterFetch();
  const lastGood = await readJsonFixture('lastgood.synthetic.json');
  try {
    const skipped = await refresh({
      fetchImpl, now: NOW, contentPath: target,
      env: { MAXPREPS_SKIP_REFRESH: '1' }, log: () => {}, errorLog: () => {},
    });
    assert.deepEqual(skipped, { wrote: false, skipped: true });
    assert.equal(await readFile(target, 'utf8').catch(() => null), null, 'skip writes nothing');

    await writeFile(target, JSON.stringify(lastGood), 'utf8');
    const ok = await refresh({
      fetchImpl, now: NOW, contentPath: target, env: {}, log: () => {}, errorLog: () => {},
    });
    assert.equal(ok.wrote, true);
    const written = JSON.parse(await readFile(target, 'utf8'));
    assert.equal(written.asOf, '2026-12-11');
    assert.doesNotThrow(() => validateSnapshot(written));
    assert.equal(
      await readFile(`${target}.tmp-${process.pid}`, 'utf8').catch(() => null),
      null,
      'atomic rename left no tmp file',
    );

    // Date regression refused: prior asOf is newer than the run date.
    const prior = JSON.parse(await readFile(target, 'utf8'));
    const regressed = await refresh({
      fetchImpl, now: new Date('2026-12-10T12:00:00Z'), contentPath: target,
      env: {}, log: () => {}, errorLog: () => {},
    });
    assert.equal(regressed.wrote, false);
    assert.deepEqual(JSON.parse(await readFile(target, 'utf8')), prior);

    // Fetch failure leaves the file byte-identical.
    const before = await readFile(target, 'utf8');
    const fail = await refresh({
      fetchImpl: stubFetch({ [ATHLETE_URL]: new Error('down') }),
      now: new Date('2026-12-12T00:00:00Z'), contentPath: target,
      env: {}, log: () => {}, errorLog: () => {},
    });
    assert.equal(fail.wrote, false);
    assert.equal(await readFile(target, 'utf8'), before);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test('api handler: GET/HEAD headers, 405, exact committed baseline on failure', async () => {
  const originalFetch = globalThis.fetch;
  const lastGood = await readJsonFixture('lastgood.synthetic.json');
  const fetchImpl = await appRouterFetch();
  try {
    const res = await handler(new Request('https://example.com/api/maxpreps'), { fetchImpl, lastGood });
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('Cache-Control'), 's-maxage=3600, stale-while-revalidate=86400');
    assert.equal(res.headers.get('X-Robots-Tag'), 'noindex, nofollow');
    const body = await res.json();
    assert.equal(body.fresh, true);
    assert.doesNotThrow(() => validateSnapshot(body));

    const head = await handler(new Request('https://example.com/api/maxpreps', { method: 'HEAD' }), { fetchImpl, lastGood });
    assert.equal(head.status, 200);
    assert.equal(await head.text(), '');
    assert.equal(head.headers.get('X-Robots-Tag'), 'noindex, nofollow');

    const post = await handler(new Request('https://example.com/api/maxpreps', { method: 'POST' }));
    assert.equal(post.status, 405);
  } finally {
    globalThis.fetch = originalFetch;
  }

  globalThis.fetch = stubFetch({});
  try {
    const res = await handler(new Request('https://example.com/api/maxpreps'));
    assert.equal(res.status, 200);
    const text = await res.text();
    assert.ok(!text.includes('NaN'));
    const body = JSON.parse(text);
    assert.equal(body.fresh, false);
    const { fresh, ...snapshot } = body;
    assert.deepEqual(snapshot, committedBaseline, 'exact committed last-good served');
  } finally {
    globalThis.fetch = originalFetch;
  }
});
