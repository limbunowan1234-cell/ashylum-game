/**
 * Prototype dummy data. Instead of hand-writing standings, we run the real rules engine once with a
 * fixed seed, so every screen (dashboard, results, Ashylum, Day Leader) shows a consistent, rule-correct
 * 5-day storyline. Seed 881: "you" (Tenzin) are demoted on Day 2, saved by the Day Leader, survive the
 * mark, become Day Leader on Days 3 and 4, and qualify for the Championship.
 */
import { runGame } from '../sim/engine';
import { ASHYLUM_GAMES, CHAMPIONSHIP_GAME, MAIN_GAMES } from '../sim/games';
import { BASELINE, type DayLog, type Status } from '../sim/types';

export const STORY_SEED = 881;
export const YOU = 0;
export const story = runGame(STORY_SEED, BASELINE);
export const logs: DayLog[] = story.logs;
export const players = story.players;

export type CastInfo = { city: string; bio: string; hue: number };
const CAST: CastInfo[] = [
  { city: 'Darjeeling', bio: 'Tea estate analyst', hue: 42 },
  { city: 'Mumbai', bio: 'Poker dealer', hue: 210 },
  { city: 'Delhi', bio: 'Chess coach', hue: 330 },
  { city: 'Bengaluru', bio: 'Game developer', hue: 160 },
  { city: 'Kolkata', bio: 'Quiz champion', hue: 12 },
  { city: 'Gangtok', bio: 'Mountain guide', hue: 190 },
  { city: 'Pune', bio: 'Corporate lawyer', hue: 280 },
  { city: 'Jaipur', bio: 'Stand-up comic', hue: 25 },
  { city: 'Hyderabad', bio: 'Data scientist', hue: 300 },
  { city: 'Chennai', bio: 'Ex-army officer', hue: 100 },
  { city: 'Kathmandu', bio: 'Medical student', hue: 350 },
  { city: 'Shillong', bio: 'Session guitarist', hue: 140 },
  { city: 'Kalimpong', bio: 'Café owner', hue: 55 },
  { city: 'Ahmedabad', bio: 'Stock trader', hue: 230 },
  { city: 'Lucknow', bio: 'Debate coach', hue: 0 },
  { city: 'Siliguri', bio: 'Esports captain', hue: 260 },
  { city: 'Sikkim', bio: 'Monk turned engineer', hue: 35 },
  { city: 'Srinagar', bio: 'Architect', hue: 180 },
  { city: 'Goa', bio: 'Professional magician', hue: 315 },
  { city: 'Mysuru', bio: 'Classical dancer', hue: 75 },
  { city: 'Indore', bio: 'Crypto founder', hue: 200 },
  { city: 'Kochi', bio: 'Marine biologist', hue: 170 },
  { city: 'Dubai', bio: 'Hotel manager', hue: 45 },
  { city: 'London', bio: 'PhD, game theory', hue: 220 },
];
export const cast = (id: number) => CAST[id];
export const pname = (id: number) => (id === YOU ? `${players[id].name} (You)` : players[id].name);

export const gameById = (id: string) => [...MAIN_GAMES, ...ASHYLUM_GAMES, CHAMPIONSHIP_GAME].find((g) => g.id === id)!;

/** State at the START of a day (before its matches). */
export function startOfDay(day: number): { status: Record<number, Status>; totals: Record<number, number> } {
  if (day <= 1) {
    return {
      status: Object.fromEntries(players.map((p) => [p.id, 'main' as Status])),
      totals: Object.fromEntries(players.map((p) => [p.id, 0])),
    };
  }
  const prev = logs[day - 2];
  return { status: prev.status, totals: prev.totals };
}

/** Overall ranking of non-eliminated players by total points. */
export function standings(totals: Record<number, number>, status: Record<number, Status>) {
  return players
    .map((p) => ({ id: p.id, total: totals[p.id], status: status[p.id] }))
    .sort((a, b) => (a.status === 'eliminated' ? 1 : 0) - (b.status === 'eliminated' ? 1 : 0) || b.total - a.total);
}

export function isMarkedOn(day: number, id: number) {
  const prev = logs[day - 2];
  return !!prev && prev.dlPick === id;
}

/** Last N days of form for a player: Main or Ashylum rank as "rank/size" strings + sparkline values (0..1, higher = better). */
export function form(id: number, uptoDay: number) {
  const out: { day: number; where: 'main' | 'ashylum'; rank: number; size: number; score: number }[] = [];
  for (const l of logs.slice(0, uptoDay)) {
    const m = l.main.find((r) => r.id === id);
    const a = l.ashylum.find((r) => r.id === id);
    if (a) out.push({ day: l.day, where: 'ashylum', rank: a.rank, size: l.ashylum.length, score: 1 - (a.rank - 1) / Math.max(1, l.ashylum.length - 1) });
    else if (m) out.push({ day: l.day, where: 'main', rank: m.rank, size: l.main.length, score: 1 - (m.rank - 1) / Math.max(1, l.main.length - 1) });
  }
  return out;
}
