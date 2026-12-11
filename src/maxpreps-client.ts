import { asOfLabel, currentStatLabels, rankingContexts, scheduleDateLabel, scheduleRows, seasonRecord } from './content/maxpreps-display.mjs';

const limits = {
  ppg: 100, apg: 50, rpg: 60, spg: 30, bpg: 30, pointsPer32: 100,
  gamesPlayed: 70, wins: 70, losses: 70,
};
const isoDay = /^\d{4}-\d{2}-\d{2}$/;
const finalScore = /^([WL]) (\d{1,3})-(\d{1,3})$/;
type Game = { date: string; opponent: string; result?: string; when?: string };

function validDay(day: unknown): day is string {
  return typeof day === 'string' && isoDay.test(day) && !Number.isNaN(Date.parse(day))
    && new Date(day).toISOString().startsWith(day);
}

function validResult(result: unknown) {
  if (typeof result !== 'string') return false;
  const score = result.match(finalScore);
  if (!score) return false;
  const [, , winner, loser] = score;
  return Number(winner) > Number(loser);
}

function renderGame(game: Game) {
  const row = document.createElement('tr');
  row.dataset.maxprepsDate = game.date;
  row.dataset.maxprepsOpponent = game.opponent;
  const date = document.createElement('th');
  date.scope = 'row';
  const time = document.createElement('time');
  time.dateTime = game.date;
  time.textContent = scheduleDateLabel(game.date, Boolean(game.result));
  date.append(time);
  row.append(date);
  row.insertCell().textContent = game.opponent;
  const outcome = document.createElement('span');
  outcome.dataset.maxprepsOutcome = '';
  outcome.className = game.result ? 'schedule-outcome is-result' : 'schedule-outcome';
  outcome.textContent = game.result ?? game.when ?? '';
  row.insertCell().append(outcome);
  return row;
}

async function refresh() {
  try {
    const response = await fetch('/api/maxpreps', { headers: { Accept: 'application/json' } });
    if (!response.ok) return;
    const data = await response.json();
    const dates = Array.from(document.querySelectorAll<HTMLTimeElement>('[data-maxpreps-as-of]'));
    const source = document.querySelector<HTMLAnchorElement>('[data-maxpreps-source]');
    if (data?.fresh !== true || data.source !== source?.href || !validDay(data.asOf)
      || dates.some(date => date.dateTime > data.asOf)) return;

    const { stats, schedule } = data;
    if (!stats || !Object.entries(limits).every(([key, limit]) =>
      typeof stats[key] === 'number' && Number.isFinite(stats[key]) && stats[key] >= 0 && stats[key] <= limit
    )) return;
    if (![stats.gamesPlayed, stats.wins, stats.losses].every(Number.isInteger)
      || stats.gamesPlayed < 1 || stats.wins + stats.losses < stats.gamesPlayed) return;
    if (!schedule || !Array.isArray(schedule.played) || !Array.isArray(schedule.upcoming)) return;
    if (!schedule.played.every(game => validResult(game?.result))
      || !schedule.upcoming.every(game => game?.result === undefined)
      || schedule.played.filter(game => game.result.startsWith('W')).length !== stats.wins
      || schedule.played.length !== stats.wins + stats.losses) return;
    const games: Game[] = scheduleRows(schedule);
    if (!games.length || !games.every(game => validDay(game.date) && typeof game.opponent === 'string'
      && game.opponent.trim() && (game.result || (typeof game.when === 'string' && game.when.trim())))) return;
    if (new Set(games.map(game => JSON.stringify([game.date, game.opponent]))).size !== games.length) return;

    const ranks = stats.rankings ?? {};
    if (typeof ranks !== 'object' || Array.isArray(ranks) || Object.entries(ranks).some(([key, rank]) =>
      !Object.hasOwn(rankingContexts, key) || typeof rank !== 'number' || !Number.isInteger(rank) || rank < 1 || rank > 100_000
    )) return;
    const list = document.querySelector('[data-maxpreps-ranks]');
    const rankHeading = document.querySelector<HTMLElement>('[data-maxpreps-rank-heading]');
    const gameTable = document.querySelector('[data-maxpreps-schedule]');
    if (!list || !rankHeading || !gameTable) return;

    const rankList = Object.entries(rankingContexts).flatMap(([key, context]) => {
      if (!Object.hasOwn(ranks, key)) return [];
      const item = document.createElement('li');
      const rank = document.createElement('strong');
      rank.dataset.maxprepsRank = key;
      rank.textContent = `#${ranks[key]}`;
      item.append(rank, ` ${context}`);
      return [item];
    });
    const gameRows = games.map(renderGame);

    for (const node of document.querySelectorAll<HTMLElement>('[data-current-stat]')) {
      const key = node.dataset.currentStat!;
      if (Object.hasOwn(currentStatLabels, key)) node.textContent = String(stats[key]);
    }
    for (const date of dates) {
      date.dateTime = data.asOf;
      date.textContent = asOfLabel(data.asOf);
    }
    const record = document.querySelector('[data-maxpreps-record]');
    if (record) record.textContent = seasonRecord(stats);
    rankHeading.hidden = rankList.length === 0;
    list.replaceChildren(...rankList);
    gameTable.replaceChildren(...gameRows);
  } catch {
    // The page already contains the validated snapshot.
  }
}

function refreshAfterPaint() {
  window.setTimeout(() => void refresh(), 1100);
}

if (document.readyState === 'complete') refreshAfterPaint();
else window.addEventListener('load', refreshAfterPaint, { once: true });
