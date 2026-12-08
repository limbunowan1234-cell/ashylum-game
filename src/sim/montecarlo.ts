import { craft, overallSkill, rawAbility, runGame } from './engine';
import { BASELINE, type SimConfig } from './types';

export type Scenario = { id: string; group: string; label: string; config: SimConfig };

/** Balance changes recommended after the first sweep (see docs/SIMULATION_REPORT.md). */
export const RECOMMENDED: SimConfig = { ...BASELINE, markLine: 'third', eliminate: [2, 2, 4, 4], lifeline: true, points: 'escalating-quarter' };

const v = (patch: Partial<SimConfig>): SimConfig => ({ ...BASELINE, ...patch });

/** One-factor-at-a-time variants around the proposed baseline. */
export const SCENARIOS: Scenario[] = [
  { id: 'baseline', group: 'Baseline', label: 'Proposed baseline', config: BASELINE },
  { id: 'recommended', group: 'Recommended', label: 'Recommended (v0.2)', config: RECOMMENDED },
  { id: 'dl-off', group: 'Day Leader', label: 'Privilege off', config: v({ dayLeader: 'off' }) },
  { id: 'dl-before', group: 'Day Leader', label: 'Pick before eliminations', config: v({ dayLeader: 'before' }) },
  { id: 'dl-lock', group: 'Day Leader', label: 'After + leader lock', config: v({ leaderLock: true }) },
  { id: 'mark-last', group: 'Mark Line', label: 'Marked: last place only', config: v({ markLine: 'last' }) },
  { id: 'mark-third', group: 'Mark Line', label: 'Marked: bottom third', config: v({ markLine: 'third' }) },
  { id: 'quota-flat', group: 'Quota', label: 'Eliminate 3-3-3-3', config: v({ eliminate: [3, 3, 3, 3] }) },
  { id: 'quota-back', group: 'Quota', label: 'Eliminate 1-2-4-5', config: v({ eliminate: [1, 2, 4, 5] }) },
  { id: 'quota-2244', group: 'Quota', label: 'Eliminate 2-2-4-4', config: v({ eliminate: [2, 2, 4, 4] }) },
  { id: 'quota-front', group: 'Quota', label: 'Eliminate 4-4-2-2', config: v({ eliminate: [4, 4, 2, 2] }) },
  { id: 'pts-flat', group: 'Points', label: 'Flat, full cumulative', config: v({ points: 'flat' }) },
  { id: 'pts-esc', group: 'Points', label: 'Escalating, full cumulative', config: v({ points: 'escalating' }) },
  { id: 'pts-quarter', group: 'Points', label: 'Escalating, 25% cumulative', config: v({ points: 'escalating-quarter' }) },
  { id: 'pts-rank', group: 'Points', label: 'Escalating, Day 5 score only', config: v({ points: 'rank-only' }) },
  { id: 'ally-none', group: 'Alliances', label: 'No alliances', config: v({ alliances: 'none' }) },
  { id: 'ally-strong', group: 'Alliances', label: 'Strong alliances', config: v({ alliances: 'strong' }) },
  { id: 'lifeline', group: 'Lifeline', label: 'Lifeline on', config: v({ lifeline: true }) },
  { id: 'mix-skill', group: 'Game mix', label: 'Solo-skill heavy', config: v({ gameMix: 'skill' }) },
  { id: 'mix-strategy', group: 'Game mix', label: 'Interactive-strategy heavy', config: v({ gameMix: 'strategy' }) },
  { id: 'luck-low', group: 'Model sensitivity', label: 'Luck ×0.6', config: v({ luck: 0.6 }) },
  { id: 'luck-high', group: 'Model sensitivity', label: 'Luck ×1.5', config: v({ luck: 1.5 }) },
];

export type Metrics = {
  runs: number;
  /** P(win) per skill quartile (Q1 = most skilled). Fair share = 1/24 per player → 25% per quartile. */
  winByQuartile: number[];
  finalByQuartile: number[];
  /** P(alive at end of day d) per quartile, d = 0..5 (0 = start). */
  survivalByQuartile: number[][];
  avgPointsByQuartile: number[];
  avgFinalPoints: number;
  /** Avg demotions per player; share of players demoted at least once. */
  demotionsPerPlayer: number;
  demotedAtLeastOnce: number;
  ashylumWinsPerRun: number;
  dlPromotionsPerRun: number;
  /** P(reach final | visited Ashylum before Day 5); P(win | visited). */
  comebackFinalRate: number;
  comebackWinRate: number;
  /** Share of champions who were in the Ashylum at some point (incl. Day 5 Ashylum Final). */
  championVisitedAshylum: number;
  championWonAshylumFinal: number;
  day1LeaderWin: number;
  day1LeaderFinal: number;
  day1LeaderElimEarly: number;
  /** P(win) for the cumulative leader after Day 2. */
  day2PointsLeaderWin: number;
  allianceWinLift: number;
  allianceShare: number;
  /** DL-promoted players: P(reach final), P(win), P(sent straight back next day). */
  dlPromotedFinal: number;
  dlPromotedWin: number;
  dlSentBack: number;
  dlPickTypes: Record<string, number>;
  /** Underdog strategists: bottom-half raw ability, top-half strategy+social. */
  underdogFinal: number;
  underdogWin: number;
  lowBothFinal: number;
  topQuartileOutByDay2: number;
  leadChanges: number;
  razorThinShare: number;
  markedFailRate: number;
  lifelineUsesPerRun: number;
  dlSavesPerRun: number;
  /** Average Ashylum size on days 1–4. */
  ashylumSizeByDay: number[];
  /** 0–100 composite: lead changes, razor-thin eliminations, upsets, Ashylum comebacks. */
  tension: number;
  /** 0–100 composite: skill rewarded but not deterministic; low early elimination of top talent. */
  fairness: number;
};

export function runScenario(cfg: SimConfig, runs: number, seedBase = 1000, onProgress?: (done: number) => void): Metrics {
  const q = () => [0, 0, 0, 0];
  const wins = q();
  const finals = q();
  const pts = q();
  const survive = Array.from({ length: 6 }, q);
  let demotions = 0;
  let demotedOnce = 0;
  let ashWins = 0;
  let dlProms = 0;
  let visitedCount = 0;
  let visitedFinal = 0;
  let visitedWin = 0;
  let champVisited = 0;
  let champAF = 0;
  let d1Win = 0;
  let d1Final = 0;
  let d1Early = 0;
  let d2Win = 0;
  let allyPlayers = 0;
  let allyWins = 0;
  let soloPlayers = 0;
  let soloWins = 0;
  let dlCount = 0;
  let dlFinal = 0;
  let dlWin = 0;
  let dlBackKnown = 0;
  let dlBack = 0;
  const pickTypes: Record<string, number> = { ally: 0, weakest: 0, strongest: 0 };
  let udCount = 0;
  let udFinal = 0;
  let udWin = 0;
  let lbCount = 0;
  let lbFinal = 0;
  let topOutD2 = 0;
  let lead = 0;
  let razor = 0;
  let ashDays = 0;
  let mChecks = 0;
  let mFails = 0;
  let lifeline = 0;
  let saves = 0;
  const ashSize = [0, 0, 0, 0];
  let totalPts = 0;

  for (let r = 0; r < runs; r++) {
    const res = runGame(seedBase + r, cfg);
    const players = res.players;
    const skillRank = [...players].sort((a, b) => overallSkill(b) - overallSkill(a)).map((p) => p.id);
    const quart = (id: number) => Math.floor(skillRank.indexOf(id) / 6);
    const rawMed = median(players.map(rawAbility));
    const craftMed = median(players.map(craft));
    const finalLog = res.logs[res.logs.length - 1];
    const totals = finalLog.totals;
    const finalists = new Set(res.finalists);

    for (const p of players) {
      const qi = quart(p.id);
      const isF = finalists.has(p.id);
      const isW = res.champion === p.id;
      if (isW) wins[qi]++;
      if (isF) finals[qi]++;
      pts[qi] += totals[p.id];
      totalPts += totals[p.id];
      const out = res.eliminatedOn[p.id] ?? 6;
      for (let d = 0; d <= 5; d++) if (out > d || (d === 5 && isF)) survive[d][qi]++;
      const dm = res.demotions[p.id] ?? 0;
      demotions += dm;
      if (dm > 0) {
        demotedOnce++;
        visitedCount++;
        if (isF) visitedFinal++;
        if (isW) visitedWin++;
      }
      if (p.allianceId !== null) {
        allyPlayers++;
        if (isW) allyWins++;
      } else {
        soloPlayers++;
        if (isW) soloWins++;
      }
      const lowRaw = rawAbility(p) < rawMed;
      if (lowRaw && craft(p) >= craftMed) {
        udCount++;
        if (isF) udFinal++;
        if (isW) udWin++;
      } else if (lowRaw) {
        lbCount++;
        if (isF) lbFinal++;
      }
      if (qi === 0 && (res.eliminatedOn[p.id] ?? 99) <= 2) topOutD2++;
    }
    if (res.visitedAshylum.has(res.champion)) champVisited++;
    if (finalLog.ashylumFinalWinner === res.champion) champAF++;
    ashWins += Object.values(res.ashylumWins).reduce((a, b) => a + b, 0);
    dlProms += Object.values(res.dlPromotions).reduce((a, b) => a + b, 0);

    const d1 = res.logs[0].dayLeader;
    if (res.champion === d1) d1Win++;
    if (finalists.has(d1)) d1Final++;
    if ((res.eliminatedOn[d1] ?? 99) <= 3) d1Early++;
    const t2 = res.logs[1].totals;
    const lead2 = Number(Object.keys(t2).sort((a, b) => t2[+b] - t2[+a])[0]);
    if (res.champion === lead2) d2Win++;

    const pickedIds = new Set(res.dlPicks.map((p) => p.picked));
    for (const id of pickedIds) {
      dlCount++;
      if (finalists.has(id)) dlFinal++;
      if (res.champion === id) dlWin++;
    }
    for (const p of res.dlPicks) {
      pickTypes[p.type] = (pickTypes[p.type] ?? 0) + 1;
      if (p.sentBackNextDay !== null) {
        dlBackKnown++;
        if (p.sentBackNextDay) dlBack++;
      }
    }
    lead += res.leadChanges;
    razor += res.razorThin;
    ashDays += 4;
    mChecks += res.markedChecks;
    mFails += res.markedFails;
    lifeline += res.lifelineUses;
    saves += res.dlSaves;
    res.ashylumSizes.forEach((n, i) => (ashSize[i] += n));
    onProgress?.(r + 1);
  }

  const perQ = runs * 6;
  const winByQuartile = wins.map((w) => w / runs);
  const pickTotal = Object.values(pickTypes).reduce((a, b) => a + b, 0) || 1;
  const m: Metrics = {
    runs,
    winByQuartile,
    finalByQuartile: finals.map((f) => f / perQ),
    survivalByQuartile: survive.map((row) => row.map((c) => c / perQ)),
    avgPointsByQuartile: pts.map((p) => p / perQ),
    avgFinalPoints: totalPts / (runs * 24),
    demotionsPerPlayer: demotions / (runs * 24),
    demotedAtLeastOnce: demotedOnce / (runs * 24),
    ashylumWinsPerRun: ashWins / runs,
    dlPromotionsPerRun: dlProms / runs,
    comebackFinalRate: visitedFinal / Math.max(1, visitedCount),
    comebackWinRate: visitedWin / Math.max(1, visitedCount),
    championVisitedAshylum: champVisited / runs,
    championWonAshylumFinal: champAF / runs,
    day1LeaderWin: d1Win / runs,
    day1LeaderFinal: d1Final / runs,
    day1LeaderElimEarly: d1Early / runs,
    day2PointsLeaderWin: d2Win / runs,
    allianceWinLift: soloPlayers && allyPlayers ? allyWins / allyPlayers / Math.max(1e-9, soloWins / soloPlayers) : 1,
    allianceShare: allyPlayers / (runs * 24),
    dlPromotedFinal: dlFinal / Math.max(1, dlCount),
    dlPromotedWin: dlWin / Math.max(1, dlCount),
    dlSentBack: dlBack / Math.max(1, dlBackKnown),
    dlPickTypes: Object.fromEntries(Object.entries(pickTypes).map(([k, c]) => [k, c / pickTotal])),
    underdogFinal: udFinal / Math.max(1, udCount),
    underdogWin: udWin / Math.max(1, udCount),
    lowBothFinal: lbFinal / Math.max(1, lbCount),
    topQuartileOutByDay2: topOutD2 / perQ,
    leadChanges: lead / runs,
    razorThinShare: razor / ashDays,
    markedFailRate: mFails / Math.max(1, mChecks),
    lifelineUsesPerRun: lifeline / runs,
    dlSavesPerRun: saves / runs,
    ashylumSizeByDay: ashSize.map((n) => n / runs),
    tension: 0,
    fairness: 0,
  };
  // Tension: more lead changes, close eliminations, upsets and Ashylum champions = more tension.
  const upset = 1 - winByQuartile[0];
  m.tension = Math.round(
    100 *
      (0.3 * Math.min(1, m.leadChanges / 3) +
        0.2 * Math.min(1, m.razorThinShare / 0.4) +
        0.25 * Math.min(1, upset / 0.6) +
        0.25 * Math.min(1, m.championVisitedAshylum / 0.4)),
  );
  // Fairness: top quartile should win 40–60%; bottom quartile should still win sometimes; top talent shouldn't die early.
  const topWin = winByQuartile[0];
  const topScore = topWin < 0.4 ? topWin / 0.4 : topWin > 0.6 ? Math.max(0, 1 - (topWin - 0.6) / 0.4) : 1;
  const bottomScore = Math.min(1, (winByQuartile[2] + winByQuartile[3]) / 0.12);
  const earlyScore = Math.max(0, 1 - m.topQuartileOutByDay2 / 0.2);
  m.fairness = Math.round(100 * (0.45 * topScore + 0.3 * bottomScore + 0.25 * earlyScore));
  return m;
}

function median(xs: number[]) {
  const s = [...xs].sort((a, b) => a - b);
  return (s[(s.length - 1) >> 1] + s[s.length >> 1]) / 2;
}
