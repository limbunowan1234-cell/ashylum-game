import { ASHYLUM_GAMES, CHAMPIONSHIP_GAME, MAIN_GAMES, type GameDef } from './games';
import { createRng, type Rng } from './rng';
import {
  ATTRS,
  type AshRow,
  type Attr,
  type Candidate,
  type DayLog,
  type DlPickType,
  type MainRow,
  type RunResult,
  type SimConfig,
  type SimPlayer,
  type Status,
} from './types';

export const DAYS = 5;

const MULTIPLIERS: Record<SimConfig['points'], number[]> = {
  flat: [1, 1, 1, 1, 1],
  escalating: [1, 1, 1.2, 1.2, 1.5],
  'escalating-final': [1, 1, 1.2, 1.2, 1.5],
  'escalating-quarter': [1, 1, 1.2, 1.2, 1.5],
  'rank-only': [1, 1, 1.2, 1.2, 1.5],
};
/** How much of the cumulative total counts toward Day 5 qualification. */
const FINAL_CUMULATIVE_WEIGHT: Record<SimConfig['points'], number> = {
  flat: 1,
  escalating: 1,
  'escalating-final': 0.5,
  'escalating-quarter': 0.25,
  'rank-only': 0,
};
const ALLIANCE_BONUS: Record<SimConfig['alliances'], number> = { none: 0, normal: 0.03, strong: 0.065 };
const ALLY_PICK_PROB: Record<SimConfig['alliances'], number> = { none: 0, normal: 0.6, strong: 0.9 };

export const LIFELINE_COST = 30;
export const DL_BONUS = 10;
export const DL_NO_CANDIDATE_BONUS = 15;
export const REDEMPTION_BONUS = 10;
export const ASHYLUM_MAX_POINTS = 40;

const NAMES = [
  'Tenzin', 'Aarav', 'Meera', 'Kabir', 'Ishita', 'Rohan', 'Priya', 'Arjun', 'Sana', 'Vikram', 'Anaya', 'Dev',
  'Riya', 'Karan', 'Nisha', 'Yash', 'Pema', 'Zoya', 'Neel', 'Tara', 'Sameer', 'Leela', 'Omar', 'Diya',
];

export function generatePlayers(rng: Rng, alliances: SimConfig['alliances']): SimPlayer[] {
  const players: SimPlayer[] = NAMES.map((name, id) => {
    const attrs = {} as Record<Attr, number>;
    for (const a of ATTRS) attrs[a] = clamp(rng.normal(5.5, 1.7), 1, 10) / 10;
    return { id, name, attrs, allianceId: null };
  });
  if (alliances !== 'none') {
    // The four most socially influential players found alliances; others join with probability ~ their social score.
    const bySocial = [...players].sort((a, b) => b.attrs.social - a.attrs.social);
    const founders = bySocial.slice(0, 4);
    founders.forEach((f, i) => (f.allianceId = i));
    const size = [1, 1, 1, 1];
    for (const p of rng.shuffle(bySocial.slice(4))) {
      if (rng.chance(0.35 + 0.5 * p.attrs.social)) {
        const open = size.map((s, i) => [s, i]).filter(([s]) => s < 5);
        if (!open.length) break;
        const [, idx] = rng.pick(open);
        p.allianceId = idx;
        size[idx]++;
      }
    }
  }
  return players;
}

/** Expected skill across all game types (no luck) — used to bucket players into skill tiers. */
export function overallSkill(p: SimPlayer): number {
  const games = [...MAIN_GAMES, ...ASHYLUM_GAMES];
  let s = 0;
  for (const g of games) s += weighted(p, g);
  return s / games.length;
}
export const rawAbility = (p: SimPlayer) => (p.attrs.logic + p.attrs.memory + p.attrs.speed) / 3;
export const craft = (p: SimPlayer) => (p.attrs.strategy + p.attrs.social) / 2;

function weighted(p: SimPlayer, g: GameDef) {
  let s = 0;
  for (const [a, w] of Object.entries(g.weights) as [Attr, number][]) s += p.attrs[a] * w;
  return s;
}

/** Daily form: async players have good and bad days (work, sleep, network). Set per player per day. */
const FORM_SD = 0.05;
let form: number[] = [];

function performance(p: SimPlayer, g: GameDef, rng: Rng, pool: SimPlayer[], cfg: SimConfig): number {
  let perf = weighted(p, g) + (form[p.id] ?? 0) * cfg.luck;
  const c = p.attrs.consistency;
  let sd = g.noise * cfg.luck * (1.35 - 0.7 * c);
  if (g.risky) {
    perf += (p.attrs.risk - 0.5) * 0.08;
    sd *= 0.6 + 0.8 * p.attrs.risk;
  }
  if (g.interactive && p.allianceId !== null && ALLIANCE_BONUS[cfg.alliances] > 0) {
    const allies = pool.filter((q) => q.id !== p.id && q.allianceId === p.allianceId);
    if (allies.length) {
      const k = Math.min(3, allies.length);
      const avgStrat = (allies.reduce((s, q) => s + q.attrs.strategy, 0) + p.attrs.strategy) / (allies.length + 1);
      perf += ALLIANCE_BONUS[cfg.alliances] * (k / 3) * (0.5 + avgStrat);
    }
  }
  return perf + rng.normal(0, sd);
}

const placement = (rank: number, n: number, max: number) => (n <= 1 ? max : (max * (n - rank)) / (n - 1));

function markLineFails(rank: number, n: number, line: SimConfig['markLine']) {
  if (line === 'last') return rank === n;
  if (line === 'third') return rank > n - Math.ceil(n / 3);
  return rank > Math.ceil(n / 2);
}

type PState = {
  status: Status;
  total: number;
  marked: boolean;
  lastDlPromotedDay: number;
  lifelineUsed: boolean;
};

export type RunOptions = { record?: boolean; players?: SimPlayer[] };

export function runGame(seed: number, cfg: SimConfig, opts: RunOptions = {}): RunResult {
  const rng = createRng(seed);
  const players = opts.players ?? generatePlayers(rng, cfg.alliances);
  const byId = (id: number) => players[id];
  const st: PState[] = players.map(() => ({ status: 'main', total: 0, marked: false, lastDlPromotedDay: -9, lifelineUsed: false }));
  const mult = MULTIPLIERS[cfg.points];

  const logs: DayLog[] = [];
  const eliminatedOn: Record<number, number> = {};
  const visited = new Set<number>();
  const demotions: Record<number, number> = {};
  const ashWins: Record<number, number> = {};
  const dlProms: Record<number, number> = {};
  const dlPicks: RunResult['dlPicks'] = [];
  let leadChanges = 0;
  let prevLeader = -1;
  let razorThin = 0;
  let elimTotal = 0;
  let markedChecks = 0;
  let markedFails = 0;
  let lifelineUses = 0;
  let dlSaves = 0;
  const ashylumSizes: number[] = [];
  let prevPrivilege = -1;

  const mainOrder = scheduleMainGames(rng, cfg.gameMix);
  const ashOrder = rng.shuffle([...ASHYLUM_GAMES]);
  const snapshot = () => ({
    totals: Object.fromEntries(st.map((s, i) => [i, round1(s.total)])),
    status: Object.fromEntries(st.map((s, i) => [i, s.status])) as Record<number, Status>,
  });

  for (let day = 1; day <= DAYS; day++) {
    const m = mult[day - 1];
    const mainGame = mainOrder[day - 1];
    const ashGame = ashOrder[(day - 1) % ashOrder.length];
    form = players.map((p) => rng.normal(0, FORM_SD * (1.3 - 0.6 * p.attrs.consistency)));

    // ---------- Main Match ----------
    const pool = players.filter((p) => st[p.id].status === 'main');
    const perfs = pool.map((p) => ({ p, perf: performance(p, mainGame, rng, pool, cfg) })).sort((a, b) => b.perf - a.perf);
    const n = perfs.length;
    const main: MainRow[] = perfs.map(({ p, perf }, i) => {
      const pts = placement(i + 1, n, 100) * m;
      st[p.id].total += pts;
      return { id: p.id, perf, rank: i + 1, points: pts, total: 0, marked: st[p.id].marked };
    });
    const dayLeader = main[0].id;
    if (day < DAYS) st[dayLeader].total += DL_BONUS;

    if (day === DAYS) {
      logs.push(finalDay(main));
      break;
    }

    // ---------- Demotion ----------
    const D = Math.min(cfg.demote[day - 1], n - 1);
    const demotedSet = new Set(main.slice(n - D).map((r) => r.id));
    let lifeline: DayLog['lifeline'] = null;
    if (cfg.lifeline) {
      const first = main[n - D];
      const lastSafe = main[n - D - 1];
      const u = st[first.id];
      if (first && lastSafe && !u.lifelineUsed && !u.marked && u.total >= LIFELINE_COST && rng.chance(0.3 + 0.6 * byId(first.id).attrs.strategy)) {
        u.lifelineUsed = true;
        u.total -= LIFELINE_COST;
        demotedSet.delete(first.id);
        demotedSet.add(lastSafe.id);
        lifeline = { user: first.id, swappedWith: lastSafe.id };
        lifelineUses++;
      }
    }
    const markedChecksToday: DayLog['markedChecks'] = [];
    for (const r of main) {
      if (!st[r.id].marked) continue;
      markedChecks++;
      const fails = markLineFails(r.rank, n, cfg.markLine);
      if (fails) {
        markedFails++;
        demotedSet.add(r.id);
      } else if (!demotedSet.has(r.id)) {
        st[r.id].total += REDEMPTION_BONUS;
      }
      markedChecksToday.push({ id: r.id, survived: !demotedSet.has(r.id) });
      st[r.id].marked = false;
    }
    // previous-day DL pick bookkeeping
    const lastPick = dlPicks[dlPicks.length - 1];
    if (lastPick && lastPick.sentBackNextDay === null) lastPick.sentBackNextDay = demotedSet.has(lastPick.picked);

    const demoted = main.filter((r) => demotedSet.has(r.id)).map((r) => r.id);
    for (const id of demoted) {
      st[id].status = 'ashylum';
      demotions[id] = (demotions[id] ?? 0) + 1;
      visited.add(id);
    }
    for (const r of main) r.total = round1(st[r.id].total);

    // ---------- Ashylum Match ----------
    const carryIds = new Set(players.filter((p) => st[p.id].status === 'ashylum' && !demotedSet.has(p.id)).map((p) => p.id));
    const ashPool = players.filter((p) => st[p.id].status === 'ashylum');
    const ashPerf = ashPool.map((p) => ({ p, perf: performance(p, ashGame, rng, ashPool, cfg) })).sort((a, b) => b.perf - a.perf);
    const an = ashPerf.length;
    const ash: AshRow[] = ashPerf.map(({ p, perf }, i) => {
      const pts = placement(i + 1, an, ASHYLUM_MAX_POINTS) * m;
      st[p.id].total += pts;
      return { id: p.id, perf, rank: i + 1, points: pts, total: round1(st[p.id].total), carry: carryIds.has(p.id) };
    });
    const winner = ash[0]?.id ?? null;
    if (winner !== null) ashWins[winner] = (ashWins[winner] ?? 0) + 1;

    // Privilege holder
    let holder: number | null = cfg.dayLeader === 'off' ? null : dayLeader;
    if (holder !== null && cfg.leaderLock && holder === prevPrivilege) holder = main[1]?.id ?? null;
    prevPrivilege = holder ?? -1;

    const nonWinner = ash.filter((r) => r.id !== winner);
    const E = cfg.eliminate[day - 1];
    let eliminated: number[] = [];
    let dlPick: number | null = null;
    let dlPickType: DlPickType = 'none';
    const eligibleFor = (ids: number[]) => ids.filter((id) => st[id].lastDlPromotedDay !== day - 1);

    const choose = (eligible: number[]): void => {
      if (holder === null) return;
      if (!eligible.length) {
        st[holder].total += DL_NO_CANDIDATE_BONUS;
        return;
      }
      const leader = byId(holder);
      const ashRank = (id: number) => ash.find((r) => r.id === id)!.rank;
      const allies = eligible.filter((id) => leader.allianceId !== null && byId(id).allianceId === leader.allianceId);
      if (allies.length && rng.chance(ALLY_PICK_PROB[cfg.alliances])) {
        dlPick = allies.sort((a, b) => ashRank(a) - ashRank(b))[0];
        dlPickType = 'ally';
      } else if (rng.chance(leader.attrs.strategy * 0.8)) {
        // Strategic: bring back the least threatening player (lowest total).
        dlPick = [...eligible].sort((a, b) => st[a].total - st[b].total)[0];
        dlPickType = 'weakest';
      } else {
        dlPick = [...eligible].sort((a, b) => ashRank(a) - ashRank(b))[0];
        dlPickType = 'strongest';
      }
    };

    ashylumSizes.push(an);
    if (cfg.dayLeader === 'before') {
      choose(eligibleFor(nonWinner.map((r) => r.id)));
      const wouldDie = nonWinner.slice(Math.max(0, nonWinner.length - E)).map((r) => r.id);
      if (dlPick !== null && wouldDie.includes(dlPick)) dlSaves++;
      const rest = nonWinner.filter((r) => r.id !== dlPick);
      eliminated = rest.slice(Math.max(0, rest.length - E)).map((r) => r.id);
    } else {
      eliminated = nonWinner.slice(Math.max(0, nonWinner.length - E)).map((r) => r.id);
      const survivors = nonWinner.filter((r) => !eliminated.includes(r.id)).map((r) => r.id);
      choose(eligibleFor(survivors));
    }

    // razor-thin: eliminated player within 0.02 of the lowest survivor
    const lowestSurvivor = ash.filter((r) => !eliminated.includes(r.id) && r.id !== dlPick).pop();
    const topEliminated = ash.find((r) => eliminated.includes(r.id));
    if (lowestSurvivor && topEliminated && lowestSurvivor.perf - topEliminated.perf < 0.02) razorThin++;

    const candidates: Candidate[] = ash.map((r) => {
      if (r.id === winner) return { id: r.id, eligible: false, reason: 'winner' };
      if (cfg.dayLeader !== 'before' && eliminated.includes(r.id)) return { id: r.id, eligible: false, reason: 'eliminated' };
      if (st[r.id].lastDlPromotedDay === day - 1) return { id: r.id, eligible: false, reason: 'repeat' };
      return { id: r.id, eligible: true };
    });

    for (const id of eliminated) {
      st[id].status = 'eliminated';
      eliminatedOn[id] = day;
    }
    elimTotal += eliminated.length;
    if (winner !== null) st[winner].status = 'main';
    if (dlPick !== null) {
      const id: number = dlPick;
      st[id].status = 'main';
      st[id].marked = true;
      st[id].lastDlPromotedDay = day;
      dlProms[id] = (dlProms[id] ?? 0) + 1;
      dlPicks.push({ type: dlPickType, picked: id, sentBackNextDay: null });
    }
    const carryOver = players.filter((p) => st[p.id].status === 'ashylum').map((p) => p.id);

    trackLead();
    logs.push({
      day,
      mainGame: mainGame.id,
      ashylumGame: ashGame.id,
      main,
      dayLeader,
      privilegeHolder: holder,
      demoted,
      markedChecks: markedChecksToday,
      lifeline,
      ashylum: ash,
      ashylumWinner: winner,
      eliminated,
      candidates,
      dlPick,
      dlPickType,
      carryOver,
      ...snapshot(),
    });
  }

  function trackLead() {
    let best = -1;
    let bestPts = -Infinity;
    st.forEach((s, i) => {
      if (s.status !== 'eliminated' && s.total > bestPts) {
        bestPts = s.total;
        best = i;
      }
    });
    if (prevLeader !== -1 && best !== prevLeader) leadChanges++;
    prevLeader = best;
  }

  // ---------- Day 5 ----------
  function finalDay(today: MainRow[]): DayLog {
    const day = DAYS;
    const m = mult[day - 1];
    const w = FINAL_CUMULATIVE_WEIGHT[cfg.points];
    const prevTotals = (id: number) => st[id].total - today.find((r) => r.id === id)!.points;
    const qualScore = (r: MainRow) => r.points + w * prevTotals(r.id);
    const ranked = [...today].sort((a, b) => qualScore(b) - qualScore(a) || a.rank - b.rank);
    const seats = Math.min(cfg.finalMainSeats, ranked.length);
    const qualifiers = ranked.slice(0, seats).map((r) => r.id);
    for (const r of today) {
      if (st[r.id].marked) {
        markedChecks++;
        if (!qualifiers.includes(r.id)) markedFails++;
      }
    }
    const lastPick = dlPicks[dlPicks.length - 1];
    if (lastPick && lastPick.sentBackNextDay === null) lastPick.sentBackNextDay = !qualifiers.includes(lastPick.picked);

    const finalPool = players.filter((p) => (st[p.id].status === 'main' && !qualifiers.includes(p.id)) || st[p.id].status === 'ashylum');
    for (const p of finalPool) if (st[p.id].status === 'main') visited.add(p.id);
    const ashGame = rng.pick(ASHYLUM_GAMES);
    const ashPerf = finalPool
      .map((p) => {
        let perf = performance(p, ashGame, rng, finalPool, cfg);
        if (st[p.id].marked) perf *= 0.9;
        return { p, perf };
      })
      .sort((a, b) => b.perf - a.perf);
    const an = ashPerf.length;
    const carrySet = new Set(players.filter((p) => st[p.id].status === 'ashylum').map((p) => p.id));
    const ash: AshRow[] = ashPerf.map(({ p, perf }, i) => {
      const pts = placement(i + 1, an, ASHYLUM_MAX_POINTS) * m;
      st[p.id].total += pts;
      return { id: p.id, perf, rank: i + 1, points: pts, total: round1(st[p.id].total), carry: carrySet.has(p.id) };
    });
    const afWinner = ash[0]?.id ?? null;
    const finalists = afWinner !== null ? [...qualifiers, afWinner] : [...qualifiers];
    const eliminated = ash.slice(1).map((r) => r.id);
    for (const id of eliminated) {
      st[id].status = 'eliminated';
      eliminatedOn[id] = DAYS;
    }
    elimTotal += eliminated.length;
    if (afWinner !== null) ashWins[afWinner] = (ashWins[afWinner] ?? 0) + 1;

    const fp = finalists.map((id) => byId(id));
    const champ = fp
      .map((p) => {
        const seed = qualifiers.indexOf(p.id);
        const seedBonus = seed === -1 ? 0 : (seats - seed) * 0.008;
        return { id: p.id, perf: performance(p, CHAMPIONSHIP_GAME, rng, fp, cfg) + seedBonus, rank: 0 };
      })
      .sort((a, b) => b.perf - a.perf)
      .map((r, i) => ({ ...r, rank: i + 1 }));
    for (const id of finalists) {
      st[id].status = 'finalist';
      eliminatedOn[id] = DAYS + 1;
    }
    st[champ[0].id].status = 'champion';
    trackLead();
    for (const r of today) r.total = round1(st[r.id].total);
    return {
      day,
      mainGame: mainOrder[day - 1].id,
      ashylumGame: ashGame.id,
      main: today,
      dayLeader: today[0].id,
      privilegeHolder: null,
      demoted: today.filter((r) => !qualifiers.includes(r.id)).map((r) => r.id),
      markedChecks: today.filter((r) => r.marked).map((r) => ({ id: r.id, survived: qualifiers.includes(r.id) })),
      lifeline: null,
      ashylum: ash,
      ashylumWinner: afWinner,
      eliminated,
      candidates: [],
      dlPick: null,
      dlPickType: 'none',
      carryOver: [],
      qualifiers,
      ashylumFinalWinner: afWinner,
      championship: champ,
      champion: champ[0].id,
      ...snapshot(),
    };
  }

  const finalLog = logs[logs.length - 1];
  return {
    players,
    logs: opts.record === false ? [] : logs,
    champion: finalLog.champion!,
    finalists: [...(finalLog.qualifiers ?? []), ...(finalLog.ashylumFinalWinner != null ? [finalLog.ashylumFinalWinner] : [])],
    eliminatedOn,
    visitedAshylum: visited,
    demotions,
    ashylumWins: ashWins,
    dlPromotions: dlProms,
    leadChanges,
    razorThin,
    eliminationsTotal: elimTotal,
    markedChecks,
    markedFails,
    lifelineUses,
    dlSaves,
    ashylumSizes,
    dlPicks,
  };
}

/** Five Main games for the five days, drawn without repeats according to the mix. */
function scheduleMainGames(rng: Rng, mix: SimConfig['gameMix']): GameDef[] {
  const weight = (g: GameDef) => (mix === 'balanced' ? 1 : mix === 'skill' ? (g.interactive ? 0.25 : 3) : g.interactive ? 3 : 0.25);
  const pool = [...MAIN_GAMES];
  const out: GameDef[] = [];
  while (out.length < DAYS && pool.length) {
    const total = pool.reduce((s, g) => s + weight(g), 0);
    let r = rng.next() * total;
    let i = 0;
    for (; i < pool.length - 1; i++) {
      r -= weight(pool[i]);
      if (r <= 0) break;
    }
    out.push(pool.splice(i, 1)[0]);
  }
  return out;
}

function clamp(v: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, v));
}
function round1(v: number) {
  return Math.round(v * 10) / 10;
}
