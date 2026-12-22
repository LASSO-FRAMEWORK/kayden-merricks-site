// MaxPreps data lane for the Kayden Merricks recruiting site.
//
// Two authorized transports, no others:
//  1. Pages Router LEGACY path: buildId parsed from the actual __NEXT_DATA__
//     script JSON, then GET /_next/data/<buildId>/<path>.json for both pages
//     (query preserved). Response JSON is mapped through strict known
//     normalized pageProps subtrees. Any HTTP/JSON/shape failure falls back to
//     last-good — the HTML is never parsed instead.
//  2. App Router path (narrowly gated on the positive self.__next_f marker
//     plus independently verified 2026-27 season markers on both pages): maps
//     the Quick Stats table, Stat Leader rankings table, team record header,
//     and schedule table rows verified in the live HTML on 2026-12-11.
//
// On any failure the exact supplied validated last-good object is returned
// (date and all fields preserved); there are no invented fallback values.

export const ATHLETE_URL =
  'https://www.maxpreps.com/fl/gainesville/pk-yonge-blue-wave/athletes/kayden-merricks/?careerid=t5p0jto41g133';
export const SCHEDULE_URL =
  'https://www.maxpreps.com/fl/gainesville/pk-yonge-blue-wave/basketball/schedule/';
export const USER_AGENT = 'Kayden Merricks site auto-update';

const ORIGIN = 'https://www.maxpreps.com';
const ATHLETE_PATH = '/fl/gainesville/pk-yonge-blue-wave/athletes/kayden-merricks';
const SCHEDULE_PATH = '/fl/gainesville/pk-yonge-blue-wave/basketball/schedule';
const CAREER_QUERY = '?careerid=t5p0jto41g133';
const DEFAULT_TIMEOUT_MS = 15000;
const SEASON_START = 2026;
const APP_ROUTER_MARKER = /self\.__next_f\s*=/;
const NUM_TOKEN = '\\d+(?:\\.\\d+)?';

const QUICK_STAT_LABELS = {
  'Games Played': 'gamesPlayed',
  'Points Per Game': 'ppg',
  'Assists Per Game': 'apg',
  'Rebounds Per Game': 'rpg',
  'Steals Per Game': 'spg',
  'Blocks Per Game': 'bpg',
};

const RANKING_CONTEXTS = [
  { key: 'national', match: (name) => /national/i.test(name) },
  { key: 'state', match: (name) => /^(florida|fl)$/i.test(name.trim()) },
  { key: 'division', match: (name) => /^division\s/i.test(name.trim()) },
  { key: 'district', match: (name) => /district/i.test(name) },
];

const RESULT_RE = /^[WL] \d{1,3}-\d{1,3}$/;

// ---------- low-level helpers ----------

export function unescapeHtml(text) {
  return String(text)
    .replace(/&#x27;|&#39;|&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}

function safeString(value, maxLength = 240) {
  if (typeof value !== 'string') return '';
  return value
    .replace(/[<>{}\\\u0000-\u001f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

function toNonNegNumber(value) {
  const n = typeof value === 'string' && /^\d+(?:\.\d+)?$/.test(value) ? Number(value) : value;
  return Number.isFinite(n) && n >= 0 ? n : null;
}

function toPositiveInt(value) {
  const n = typeof value === 'string' && /^\d+$/.test(value) ? Number(value) : value;
  return Number.isInteger(n) && n > 0 ? n : null;
}

function isIsoDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

function isoDate(date) {
  return date.toISOString().slice(0, 10);
}

function normalizeOpponent(value) {
  return safeString(value).toLowerCase().replace(/[^a-z0-9]/g, '');
}

// Result scores are displayed winner-first for both W and L ("W 74-66",
// "L 63-57"), so the winning score must exceed the losing one; ties and
// reversed pairs are invalid.
function scoreDirectionOk(result) {
  if (!RESULT_RE.test(result ?? '')) return false;
  const [a, b] = result.slice(2).split('-').map(Number);
  return a > b;
}

// Strip publication enrichment from a baseline opponent label down to the
// plain opponent identity: leading vs/@, parentheticals (unless the
// parenthetical itself names the opponent, e.g. "(vs Lakeland per MaxPreps)"),
// and comma tails (", Jersey Night").
function cleanPublishedOpponent(label) {
  const s = String(label ?? '');
  const inner = s.match(/\((?:vs|@)\s*([^,)]+?)(?:\s+per\s+maxpreps)?\s*\)/i);
  if (inner) return normalizeOpponent(inner[1]);
  return normalizeOpponent(
    s
      .replace(/\([^)]*\)/g, '')
      .replace(/^(vs|@)\s+/i, '')
      .split(',')[0],
  );
}

function labelHomeAway(label) {
  const m = String(label ?? '').match(/^\s*(vs|@)\s/i);
  if (!m) return null;
  return m[1] === '@' ? 'away' : 'home';
}

// When the provider's home/away contradicts the baseline label prefix, apply
// the provider's prefix and drop the now-contradictory "(home)" status while
// preserving verified event/venue enrichment.
function relabelForHomeAway(label, homeAway) {
  const current = labelHomeAway(label);
  if (!current || !homeAway || current === homeAway) return label;
  const rest = String(label)
    .replace(/^\s*(vs|@)\s*/i, '')
    .replace(/\s*\(home\)/i, '')
    .replace(/,\s*home\)/i, ')');
  return `${homeAway === 'away' ? '@' : 'vs'} ${rest}`;
}

// Baseline "when" may carry a venue prefix: "The Villages, 5:00pm". Keep the
// venue, update the time from source.
function mergeWhen(baselineWhen, freshTime) {
  const time = safeString(freshTime) || 'TBA';
  const base = typeof baselineWhen === 'string' ? baselineWhen : '';
  const comma = base.lastIndexOf(', ');
  if (comma > 0) return `${base.slice(0, comma)}, ${time}`;
  return time;
}

// ---------- provider probing ----------

// buildId is parsed from the actual __NEXT_DATA__ script JSON, never guessed.
export function probeNextData(html) {
  const isAppRouterFlight = APP_ROUTER_MARKER.test(html);
  const script = html.match(
    /<script id="__NEXT_DATA__" type="application\/json">([\s\S]*?)<\/script>/,
  );
  let buildId = null;
  if (script) {
    try {
      const data = JSON.parse(script[1]);
      if (typeof data?.buildId === 'string' && /^[\w-]{1,64}$/.test(data.buildId)) {
        buildId = data.buildId;
      }
    } catch {
      buildId = null;
    }
  }
  return {
    hasNextDataScript: Boolean(script),
    buildId,
    isAppRouterFlight,
    reason: buildId
      ? 'pages-router-next-data'
      : isAppRouterFlight
        ? 'app-router-flight-no-buildid'
        : 'no-next-markers',
  };
}

async function fetchText(url, { fetchImpl, timeoutMs, accept = 'text/html' }) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetchImpl(url, {
      headers: { 'User-Agent': USER_AGENT, Accept: accept },
      signal: controller.signal,
      redirect: 'follow',
    });
    const status = res.status;
    if (!res.ok) {
      const err = new Error(`HTTP ${status} for ${url}`);
      err.status = status;
      throw err;
    }
    const text = await res.text();
    return { status, text, bytes: text.length };
  } finally {
    clearTimeout(timer);
  }
}

// ---------- App Router mapping (gated, verified live 2026-12-11) ----------

export function parseAthlete(html) {
  if (typeof html !== 'string' || !APP_ROUTER_MARKER.test(html)) {
    throw new Error('athlete page lacks the App Router marker');
  }
  const caption = html.match(/quick stats for the (2026)-27 season/i);
  if (!caption) throw new Error('athlete page lacks the 2026-27 quick stats caption');
  const seasonStartYear = Number.parseInt(caption[1], 10);

  const stats = {};
  const rowRe = new RegExp(`<tr[^>]*><td[^>]*>([^<]+)<\\/td><td[^>]*>(${NUM_TOKEN})<\\/td>`, 'g');
  let m;
  while ((m = rowRe.exec(html)) !== null) {
    const key = QUICK_STAT_LABELS[m[1].trim()];
    if (!key) continue;
    const n = toNonNegNumber(m[2]);
    if (n === null) throw new Error(`non-numeric quick stat for ${m[1]}`);
    if (key === 'gamesPlayed' && !Number.isInteger(n)) {
      throw new Error(`gamesPlayed is not an integer token: ${m[2]}`);
    }
    stats[key] = n;
  }
  for (const key of Object.values(QUICK_STAT_LABELS)) {
    if (!(key in stats)) throw new Error(`quick stat missing: ${key}`);
  }

  const per32 = html.match(
    new RegExp(`<div class="val">(${NUM_TOKEN})<\\/div><div class="name">Points Per 32<\\/div>`),
  );
  if (!per32) throw new Error('points per 32 missing from athlete page');
  const per32n = toNonNegNumber(per32[1]);
  if (per32n === null) throw new Error(`points per 32 invalid token: ${per32[1]}`);
  stats.pointsPer32 = per32n;

  const rankings = {};
  const rankRe = /<tr[^>]*><td[^>]*>(\d+)<\/td><td[^>]*><a[^>]*>([^<]+)<\/a><\/td><\/tr>/g;
  while ((m = rankRe.exec(html)) !== null) {
    const rank = toPositiveInt(m[1]);
    const board = unescapeHtml(m[2]);
    if (rank === null) continue;
    for (const ctx of RANKING_CONTEXTS) {
      if (ctx.match(board) && !(ctx.key in rankings)) rankings[ctx.key] = rank;
    }
  }

  return { stats, rankings, seasonStartYear };
}

function cleanProviderOpponent(rawName) {
  let name = unescapeHtml(rawName);
  let note = '';
  const noteMatch = name.match(/\(([^)]+)\)\s*$/);
  if (noteMatch) {
    note = safeString(noteMatch[1]);
    name = name.slice(0, noteMatch.index);
  }
  name = safeString(name.replace(/\*+\s*$/, ''));
  return { opponent: name, note };
}

function seasonYearFor(month, seasonStartYear) {
  return month >= 7 ? seasonStartYear : seasonStartYear + 1;
}

export function parseSchedule(html, { seasonStartYear } = {}) {
  if (typeof html !== 'string' || !APP_ROUTER_MARKER.test(html)) {
    throw new Error('schedule page lacks the App Router marker');
  }
  // The schedule page's own season marker is always read and must agree with
  // the athlete page's caption year when that was supplied.
  const yearMatch = html.match(/<div class="year">(\d{2})-(\d{2})<\/div>/);
  if (!yearMatch) throw new Error('schedule page lacks its own season year marker');
  const startYear = 2000 + Number.parseInt(yearMatch[1], 10);
  if (startYear !== SEASON_START || yearMatch[2] !== '27'
    || (seasonStartYear !== undefined && seasonStartYear !== null && seasonStartYear !== startYear)) {
    throw new Error(`season year mismatch: athlete ${seasonStartYear} vs schedule ${startYear}`);
  }

  const recordMatch = html.match(
    /<div class="stat-label">Overall<\/div><div class="data">(\d+)-(\d+)<\/div>/,
  );
  if (!recordMatch) throw new Error('schedule page lacks the team record header');
  const teamRecord = {
    wins: Number.parseInt(recordMatch[1], 10),
    losses: Number.parseInt(recordMatch[2], 10),
  };

  const played = [];
  const upcoming = [];
  const rowRe = /<tr[^>]*>([\s\S]*?)<\/tr>/g;
  let m;
  while ((m = rowRe.exec(html)) !== null) {
    const row = m[1];
    if (!row.includes('DateTimeCell')) continue;
    const dt = row.match(/<span>(\d{1,2})\/(\d{1,2})<\/span><span>([^<]*)<\/span>/);
    const hat = row.match(/<span class="hat">(vs|@)<\/span>/);
    const name = row.match(/<span class="name">([^<]+)<\/span>/);
    if (!dt || !name) continue;
    const month = Number.parseInt(dt[1], 10);
    const day = Number.parseInt(dt[2], 10);
    if (month < 1 || month > 12 || day < 1 || day > 31) continue;
    const date = `${seasonYearFor(month, startYear)}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    if (!isIsoDate(date)) continue;
    const when = safeString(unescapeHtml(dt[3])) || 'TBA';
    const { opponent, note } = cleanProviderOpponent(name[1]);
    if (!opponent) continue;
    const homeAway = hat ? (hat[1] === 'vs' ? 'home' : 'away') : null;
    const resultSpan = row.match(/<span class="result ([WL])">/);
    const scoreSpan = row.match(/<span class="score">(\d{1,3})-(\d{1,3})<\/span>/);
    const base = { date, opponent, homeAway };
    if (note) base.note = note;
    if (resultSpan && scoreSpan) {
      const result = `${resultSpan[1]} ${scoreSpan[1]}-${scoreSpan[2]}`;
      if (!scoreDirectionOk(result)) {
        throw new Error(`score direction inconsistent for ${date}: ${result}`);
      }
      played.push({ ...base, result });
    } else {
      upcoming.push({ ...base, when });
    }
  }
  if (played.length + upcoming.length === 0) {
    throw new Error('no schedule rows parsed from schedule page');
  }
  if (played.length !== teamRecord.wins + teamRecord.losses) {
    throw new Error(
      `record header ${teamRecord.wins}-${teamRecord.losses} disagrees with ${played.length} parsed results`,
    );
  }
  return { played, upcoming, teamRecord, seasonStartYear: startYear };
}

// ---------- Pages Router LEGACY mapping (strict, synthetic provider shape) ----------

const BUILD_ID_RE = /^[\w-]{1,64}$/;

function legacyDataUrl(buildId, path, query) {
  if (!BUILD_ID_RE.test(buildId ?? '')) throw new Error(`invalid buildId: ${buildId}`);
  if (!/^(\/[a-z0-9-]+)+$/i.test(path)) throw new Error(`invalid data path: ${path}`);
  return `${ORIGIN}/_next/data/${buildId}${path}.json${query}`;
}

function mapLegacyStats(pageProps) {
  const a = pageProps?.athlete;
  if (!a || typeof a !== 'object') throw new Error('legacy athlete pageProps missing');
  if (a.seasonYear !== SEASON_START) {
    throw new Error('legacy athlete seasonYear invalid');
  }
  const stats = {};
  for (const key of ['ppg', 'apg', 'rpg', 'spg', 'bpg', 'gamesPlayed', 'pointsPer32']) {
    const n = toNonNegNumber(a.stats?.[key]);
    if (n === null) throw new Error(`legacy athlete stat missing/invalid: ${key}`);
    if (key === 'gamesPlayed' && !Number.isInteger(n)) {
      throw new Error('legacy gamesPlayed is not an integer');
    }
    stats[key] = n;
  }
  const rankings = {};
  for (const key of ['district', 'division', 'state', 'national']) {
    const r = toPositiveInt(a.rankings?.[key]);
    if (r !== null) rankings[key] = r;
  }
  return { stats, rankings, seasonStartYear: a.seasonYear };
}

function mapLegacySchedule(pageProps) {
  const rec = pageProps?.teamRecord;
  const games = pageProps?.games;
  if (!Number.isInteger(rec?.wins) || !Number.isInteger(rec?.losses)) {
    throw new Error('legacy teamRecord missing/invalid');
  }
  if (!Array.isArray(games) || games.length === 0) {
    throw new Error('legacy games list missing/empty');
  }
  const played = [];
  const upcoming = [];
  for (const g of games) {
    if (!g || !isIsoDate(g.date)) throw new Error(`legacy game date invalid: ${g?.date}`);
    const year = Number(g.date.slice(0, 4));
    const month = Number(g.date.slice(5, 7));
    if (year !== seasonYearFor(month, SEASON_START)) throw new Error('legacy schedule game lies outside 2026-27');
    const opponent = safeString(g.opponent);
    if (!opponent) throw new Error('legacy game opponent empty');
    const homeAway = g.homeAway === 'away' ? 'away' : g.homeAway === 'home' ? 'home' : null;
    const base = { date: g.date, opponent, homeAway };
    if (g.note !== undefined) base.note = safeString(g.note);
    if (g.result !== undefined && g.result !== null) {
      if (!scoreDirectionOk(g.result)) {
        throw new Error(`legacy result invalid or direction-inconsistent: ${g.result}`);
      }
      played.push({ ...base, result: g.result });
    } else {
      const when = safeString(g.when) || 'TBA';
      upcoming.push({ ...base, when });
    }
  }
  if (played.length !== rec.wins + rec.losses) {
    throw new Error('legacy record disagrees with parsed results');
  }
  return { played, upcoming, teamRecord: { wins: rec.wins, losses: rec.losses } };
}

async function fetchLegacyParsed(probes, { fetchImpl, timeoutMs, report }) {
  const defs = [
    { page: 'athlete', path: ATHLETE_PATH, query: CAREER_QUERY, map: mapLegacyStats },
    { page: 'schedule', path: SCHEDULE_PATH, query: '', map: mapLegacySchedule },
  ];
  const out = {};
  for (const def of defs) {
    const buildId = probes[def.page]?.buildId;
    if (!buildId) throw new Error(`no buildId on ${def.page} page for legacy data route`);
    const url = legacyDataUrl(buildId, def.path, def.query);
    // Any HTTP/JSON/shape failure here must fall back — never parse HTML —
    // and the failure status is recorded.
    let res;
    try {
      res = await fetchText(url, { fetchImpl, timeoutMs, accept: 'application/json' });
    } catch (err) {
      report.nextDataAttempts.push({ page: def.page, url, status: err.status ?? 'error' });
      throw err;
    }
    report.nextDataAttempts.push({ page: def.page, url, status: res.status });
    let json;
    try {
      json = JSON.parse(res.text);
    } catch {
      throw new Error(`legacy ${def.page} data route returned invalid JSON`);
    }
    if (!json || typeof json.pageProps !== 'object' || json.pageProps === null) {
      throw new Error(`legacy ${def.page} data route lacks pageProps`);
    }
    out[def.page] = def.map(json.pageProps);
  }
  return out;
}

// ---------- snapshot assembly ----------

function freshLabel(row) {
  const hat = row.homeAway === 'away' ? '@' : 'vs';
  const note = row.note ? ` (${row.note})` : '';
  return `${hat} ${row.opponent}${note}`;
}

function providerIdentity(row, baselineRow) {
  const freshNorm = normalizeOpponent(row.opponent);
  if (!freshNorm) return false;
  const provided = normalizeOpponent(baselineRow.providerOpponent ?? '');
  if (provided && provided === freshNorm) return true;
  return cleanPublishedOpponent(baselineRow.opponent) === freshNorm;
}

// Reconcile fresh provider rows against baseline rows.
//  1. Exact date matching (identity via providerOpponent/cleaned label, TBA
//     rules). Matched rows keep the baseline's exact published label (prefix
//     corrected when provider home/away contradicts it), venue prefix in
//     `when`, and metadata; score/time update from source. Upcoming -> played
//     transitions keep the label; played -> unplayed is rejected.
//  2. Unambiguous rescheduling: leftover baseline and incoming rows pair up
//     across dates only on unique identical opponent + homeAway (both sources
//     verified); ambiguity rejects the run.
//  3. Same-date leftover rows with a different non-TBA opponent: official
//     provider identity wins, the confirmed shared date is preserved.
//  4. Any baseline row still unmatched is a lost game: reject the whole run.
function reconcileSchedule(schedule, baselineSchedule) {
  const baseline = [
    ...(baselineSchedule?.played ?? []).map((r) => ({ ...r, kind: 'played' })),
    ...(baselineSchedule?.upcoming ?? []).map((r) => ({ ...r, kind: 'upcoming' })),
  ];
  const freshAll = [
    ...schedule.played.map((r) => ({ ...r, kind: 'played' })),
    ...schedule.upcoming.map((r) => ({ ...r, kind: 'upcoming' })),
  ];
  const usedBase = new Set();
  const usedFresh = new Set();
  const played = [];
  const upcoming = [];

  const emitMatched = (row, base) => {
    if (base.kind === 'played' && row.kind !== 'played') {
      throw new Error(`verified played game on ${base.date} lost its result in provider data`);
    }
    const out = { ...base };
    delete out.kind;
    out.date = row.date;
    out.opponent = relabelForHomeAway(base.opponent, row.homeAway);
    if (row.kind === 'played') {
      out.result = row.result;
      delete out.when;
      played.push(out);
    } else {
      out.when = mergeWhen(base.when, row.when);
      delete out.result;
      upcoming.push(out);
    }
  };

  const emitFresh = (row) => {
    const out = { date: row.date, opponent: freshLabel(row) };
    if (row.kind === 'played') {
      out.result = row.result;
      played.push(out);
    } else {
      out.when = safeString(row.when) || 'TBA';
      upcoming.push(out);
    }
  };

  // Pass 1: exact date matching.
  for (const [fi, row] of freshAll.entries()) {
    const sameDate = (b, i) => !usedBase.has(i) && b.date === row.date;
    let idx = baseline.findIndex((b, i) => sameDate(b, i) && providerIdentity(row, b));
    if (idx === -1 && normalizeOpponent(row.opponent) === 'tba') {
      idx = baseline.findIndex((b, i) => sameDate(b, i));
    }
    if (idx === -1) {
      idx = baseline.findIndex(
        (b, i) => sameDate(b, i) && cleanPublishedOpponent(b.opponent) === 'tba',
      );
    }
    if (idx === -1) continue;
    usedBase.add(idx);
    usedFresh.add(fi);
    emitMatched(row, baseline[idx]);
  }

  // Pass 2: unambiguous rescheduling across dates.
  const leftoverBase = () => baseline.filter((_, i) => !usedBase.has(i));
  const leftoverFresh = () => freshAll.filter((_, i) => !usedFresh.has(i));
  const reschedMatch = (b, r) => {
    const previousSide = labelHomeAway(b.opponent);
    return providerIdentity(r, b) && r.homeAway && (!previousSide || previousSide === r.homeAway);
  };
  for (const [bi, b] of baseline.entries()) {
    if (usedBase.has(bi)) continue;
    const candidates = leftoverFresh().filter((r) => reschedMatch(b, r));
    if (candidates.length === 0) continue;
    const candidate = candidates[0];
    const competingBase = leftoverBase().filter((other) => reschedMatch(other, candidate));
    if (candidates.length > 1 || competingBase.length > 1) {
      throw new Error(
        `ambiguous rescheduling for baseline game ${b.date} (${b.opponent}); rejecting run`,
      );
    }
    const fi = freshAll.indexOf(candidate);
    usedBase.add(bi);
    usedFresh.add(fi);
    emitMatched(candidate, b);
  }

  // Pass 3: same-date different non-TBA opponent — official identity wins.
  for (const [fi, row] of freshAll.entries()) {
    if (usedFresh.has(fi)) continue;
    const replIdx = baseline.findIndex((b, i) => !usedBase.has(i) && b.date === row.date);
    if (replIdx !== -1) usedBase.add(replIdx);
    usedFresh.add(fi);
    emitFresh(row);
  }

  const lost = baseline.filter((_, i) => !usedBase.has(i));
  if (lost.length > 0) {
    throw new Error(
      `incomplete provider run: baseline games missing for ${lost.map((b) => b.date).join(', ')}`,
    );
  }
  return { played, upcoming };
}

export function buildSnapshot(parsed, lastGood, { now = new Date() } = {}) {
  const { athlete, schedule } = parsed;
  const lg = lastGood && typeof lastGood === 'object' ? lastGood : null;

  const wins = schedule.played.filter((g) => g.result.startsWith('W')).length;
  const losses = schedule.played.filter((g) => g.result.startsWith('L')).length;
  if (schedule.teamRecord && (schedule.teamRecord.wins !== wins || schedule.teamRecord.losses !== losses)) {
    throw new Error(
      `record header ${schedule.teamRecord.wins}-${schedule.teamRecord.losses} disagrees with parsed ${wins}-${losses}`,
    );
  }
  if (!Number.isFinite(athlete.stats.pointsPer32)) {
    throw new Error('pointsPer32 missing from provider data');
  }

  const stats = {
    ppg: athlete.stats.ppg,
    apg: athlete.stats.apg,
    rpg: athlete.stats.rpg,
    spg: athlete.stats.spg,
    bpg: athlete.stats.bpg,
    pointsPer32: athlete.stats.pointsPer32,
    gamesPlayed: athlete.stats.gamesPlayed,
    wins,
    losses,
  };
  // Threes made is a hand-supplied season count the provider quick stats
  // do not carry: a scrape that supplies one wins; when it supplies none,
  // the last-good value is preserved instead of silently dropping the field.
  if (Number.isFinite(athlete.stats.threesMade)) stats.threesMade = athlete.stats.threesMade;
  else if (Number.isFinite(lg?.stats?.threesMade)) stats.threesMade = lg.stats.threesMade;

  // Rankings are only the actual current provider ranks for the fresh date;
  // stale baseline ranks are never carried forward.
  if (Object.keys(athlete.rankings).length > 0) stats.rankings = athlete.rankings;

  const { played, upcoming } = reconcileSchedule(schedule, lg?.schedule);
  const postseason =
    typeof lg?.schedule?.postseason === 'string' ? lg.schedule.postseason : '';

  const snapshot = {
    asOf: isoDate(now),
    source: ATHLETE_URL,
    stats,
    schedule: { played, upcoming, postseason },
  };
  validateSnapshot(snapshot);
  return snapshot;
}

export function validateSnapshot(snapshot) {
  const problems = [];
  const need = (cond, msg) => {
    if (!cond) problems.push(msg);
  };
  need(snapshot && typeof snapshot === 'object', 'snapshot is not an object');
  if (!snapshot || typeof snapshot !== 'object') throw new Error(problems.join('; '));
  need(isIsoDate(snapshot.asOf), `asOf is not an ISO date: ${snapshot.asOf}`);
  need(snapshot.source === ATHLETE_URL, 'source mismatch');

  const s = snapshot.stats ?? {};
  for (const key of ['ppg', 'apg', 'rpg', 'spg', 'bpg']) {
    const n = s[key];
    need(Number.isFinite(n) && n >= 0 && n <= 80, `stats.${key} out of range: ${n}`);
  }
  for (const key of ['gamesPlayed', 'wins', 'losses']) {
    need(
      Number.isInteger(s[key]) && s[key] >= 0 && s[key] <= 40,
      `stats.${key} not a realistic nonnegative integer`,
    );
  }
  need(
    Number.isFinite(s.pointsPer32) && s.pointsPer32 >= 0 && s.pointsPer32 <= 120,
    `stats.pointsPer32 out of range: ${s.pointsPer32}`,
  );
  if ('threesMade' in s) {
    need(
      Number.isInteger(s.threesMade) && s.threesMade >= 0 && s.threesMade <= 400,
      `stats.threesMade not a realistic nonnegative integer: ${s.threesMade}`,
    );
  }
  if ('rankings' in s) {
    for (const key of ['district', 'division', 'state', 'national']) {
      if (key in s.rankings) {
        need(toPositiveInt(s.rankings[key]) !== null, `rankings.${key} not a positive integer`);
      }
    }
  }

  const sch = snapshot.schedule ?? {};
  const played = Array.isArray(sch.played) ? sch.played : [];
  const upcoming = Array.isArray(sch.upcoming) ? sch.upcoming : [];
  need(played.length + upcoming.length > 0, 'schedule is empty');
  need(played.length <= 40 && upcoming.length <= 40, 'schedule counts not sensible');
  for (const g of played) {
    need(isIsoDate(g.date), `played date not ISO: ${g.date}`);
    need(typeof g.opponent === 'string' && g.opponent.length > 0, 'played opponent empty');
    need(RESULT_RE.test(g.result ?? ''), `bad result string: ${g.result}`);
    if (RESULT_RE.test(g.result ?? '')) {
      need(scoreDirectionOk(g.result), `score direction inconsistent: ${g.result}`);
    }
  }
  for (const g of upcoming) {
    need(isIsoDate(g.date), `upcoming date not ISO: ${g.date}`);
    need(typeof g.opponent === 'string' && g.opponent.length > 0, 'upcoming opponent empty');
    need(typeof g.when === 'string' && g.when.length > 0, 'upcoming when empty');
  }
  const w = played.filter((g) => g.result.startsWith('W')).length;
  const l = played.filter((g) => g.result.startsWith('L')).length;
  need(w === s.wins && l === s.losses, `record ${s.wins}-${s.losses} != parsed ${w}-${l}`);
  // A player may miss games: GP <= team games is valid, GP > team games is not.
  need(
    s.gamesPlayed <= played.length,
    `gamesPlayed ${s.gamesPlayed} exceeds team games ${played.length}`,
  );
  need(typeof sch.postseason === 'string', 'postseason is not a string');

  if (problems.length > 0) throw new Error(`snapshot invalid: ${problems.join('; ')}`);
  return true;
}

// ---------- last-good fallback ----------

// Returns the exact supplied object when it validates, else null. No invented
// values, no dropped fields, date preserved.
export function fallbackSnapshot(lastGood) {
  if (!lastGood || typeof lastGood !== 'object') return null;
  try {
    validateSnapshot(lastGood);
  } catch {
    return null;
  }
  return lastGood;
}

// ---------- orchestration ----------

export async function fetchSnapshot(lastGood, { fetchImpl = globalThis.fetch, now, timeoutMs = DEFAULT_TIMEOUT_MS } = {}) {
  const report = {
    fetchedAt: isoDate(now ?? new Date()),
    pages: {},
    nextDataAttempts: [],
    route: null,
    fallbackUsed: false,
    errors: [],
  };
  try {
    const settled = await Promise.allSettled([
      fetchText(ATHLETE_URL, { fetchImpl, timeoutMs }),
      fetchText(SCHEDULE_URL, { fetchImpl, timeoutMs }),
    ]);
    const pages = {};
    for (const [i, name] of ['athlete', 'schedule'].entries()) {
      const r = settled[i];
      if (r.status === 'fulfilled') {
        pages[name] = r.value;
        report.pages[name] = { status: r.value.status, bytes: r.value.bytes, ...probeNextData(r.value.text) };
      } else {
        report.pages[name] = {
          status: r.reason?.status ?? 'error',
          error: String(r.reason?.message ?? r.reason),
        };
      }
    }
    if (!pages.athlete || !pages.schedule) {
      throw new Error('one or both MaxPreps pages failed to fetch');
    }

    const probes = {
      athlete: report.pages.athlete,
      schedule: report.pages.schedule,
    };
    let parsed;
    if (probes.athlete.buildId || probes.schedule.buildId) {
      report.route = 'pages-router-next-data';
      // Legacy route failures fall back; the HTML is never parsed instead.
      parsed = await fetchLegacyParsed(probes, { fetchImpl, timeoutMs, report });
    } else if (probes.athlete.isAppRouterFlight && probes.schedule.isAppRouterFlight) {
      report.route = 'app-router-html';
      const athlete = parseAthlete(pages.athlete.text);
      const schedule = parseSchedule(pages.schedule.text, {
        seasonStartYear: athlete.seasonStartYear,
      });
      parsed = { athlete, schedule };
    } else {
      throw new Error('unrecognized page structure on one or both pages');
    }

    const snapshot = buildSnapshot(parsed, lastGood, { now: now ?? new Date() });
    return { snapshot, fresh: true, report };
  } catch (err) {
    report.errors.push(String(err?.message ?? err));
    report.fallbackUsed = true;
    return { snapshot: fallbackSnapshot(lastGood), fresh: false, report };
  }
}

// ---------- CLI ----------

const CONTENT_PATH = new URL('../src/content/maxpreps.json', import.meta.url);

async function acquireLock(lockPath, { retries = 100, delayMs = 25 } = {}) {
  const { open } = await import('node:fs/promises');
  for (let attempt = 0; ; attempt += 1) {
    try {
      return await open(lockPath, 'wx');
    } catch (err) {
      if (err.code !== 'EEXIST' || attempt >= retries) throw err;
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
}

export async function refresh({
  fetchImpl = globalThis.fetch,
  now,
  contentPath = CONTENT_PATH,
  env = typeof process !== 'undefined' ? process.env : {},
  log = console.log,
  errorLog = console.error,
} = {}) {
  if (env.MAXPREPS_SKIP_REFRESH === '1') {
    log('[maxpreps] MAXPREPS_SKIP_REFRESH=1, skipping refresh');
    return { wrote: false, skipped: true };
  }
  const fsp = await import('node:fs/promises');
  const { dirname } = await import('node:path');
  const { fileURLToPath } = await import('node:url');
  const target = contentPath instanceof URL ? fileURLToPath(contentPath) : contentPath;

  let before = null;
  try {
    before = await fsp.readFile(target);
  } catch {
    // No readable prior snapshot; proceed with null last-good.
  }
  let lastGood = null;
  if (before) {
    try {
      lastGood = JSON.parse(before.toString('utf8'));
    } catch {
      lastGood = null;
    }
  }

  const { snapshot, fresh, report } = await fetchSnapshot(lastGood, { fetchImpl, now });
  log(`[maxpreps] report: ${JSON.stringify(report)}`);
  if (!fresh || !snapshot) {
    errorLog(`[maxpreps] refresh failed, prior file left untouched: ${report.errors.join('; ')}`);
    return { wrote: false, report };
  }
  if (isIsoDate(lastGood?.asOf) && snapshot.asOf < lastGood.asOf) {
    errorLog(
      `[maxpreps] refusing to regress asOf ${lastGood.asOf} -> ${snapshot.asOf}; file left untouched`,
    );
    return { wrote: false, report };
  }

  // Overlapping prebuild safety: under an exclusive lock, reread the file and
  // compare byte-for-byte with the snapshot the fetch was based on; refuse if
  // it changed in the meantime (including a same-date rewrite).
  const lockPath = `${target}.lock`;
  let lockHandle;
  try {
    lockHandle = await acquireLock(lockPath);
  } catch (err) {
    errorLog(`[maxpreps] could not acquire lock ${lockPath}: ${err?.message ?? err}`);
    return { wrote: false, report };
  }
  const tmp = `${target}.tmp-${process.pid}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  try {
    let current = null;
    try {
      current = await fsp.readFile(target);
    } catch {
      current = null;
    }
    const unchanged =
      (before === null && current === null) ||
      (before !== null && current !== null && current.equals(before));
    if (!unchanged) {
      errorLog('[maxpreps] file changed while fetching; refusing to overwrite newer bytes');
      return { wrote: false, report, conflict: true };
    }
    await fsp.mkdir(dirname(target), { recursive: true });
    try {
      await fsp.writeFile(tmp, `${JSON.stringify(snapshot, null, 2)}\n`, 'utf8');
      await fsp.rename(tmp, target);
    } catch (err) {
      await fsp.rm(tmp, { force: true });
      throw err;
    }
  } finally {
    await lockHandle.close();
    await fsp.rm(lockPath, { force: true });
  }
  log(`[maxpreps] wrote ${target} (asOf ${snapshot.asOf})`);
  return { wrote: true, report };
}

const invokedAsCli =
  typeof process !== 'undefined' &&
  process.argv[1] &&
  import.meta.url === new URL(`file://${process.argv[1]}`).href;

if (invokedAsCli) {
  // Best effort: report failures without a nonzero exit and without touching
  // the prior file.
  refresh().catch((err) => {
    console.error(`[maxpreps] unexpected failure, prior file left untouched: ${err?.stack ?? err}`);
  });
}
