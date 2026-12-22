export const currentStatLabels = {
  ppg: 'PPG', apg: 'APG', rpg: 'RPG', spg: 'SPG', bpg: 'BPG', threesMade: '3PM', pointsPer32: 'Points per 32',
};

export const rankingContexts = {
  district: 'in 2A District 3', division: 'in Division 2A', state: 'in Florida', national: 'nationally',
};

const dateFormat = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
const playedFormat = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
const upcomingFormat = new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' });
const dateAtMidnight = day => new Date(`${day}T00:00:00Z`);

export const asOfLabel = day => dateFormat.format(dateAtMidnight(day));
export const scheduleDateLabel = (day, played) => (played ? playedFormat : upcomingFormat).format(dateAtMidnight(day)).replace(',', '');
export const seasonRecord = ({ gamesPlayed, wins, losses }) => `${gamesPlayed} ${gamesPlayed === 1 ? 'game' : 'games'} · team ${wins}-${losses}`;

export function scheduleRows(schedule) {
  return [...schedule.played, ...schedule.upcoming].sort((a, b) => a.date.localeCompare(b.date));
}
