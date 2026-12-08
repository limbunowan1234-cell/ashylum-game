export const ATTRS = ['logic', 'memory', 'speed', 'strategy', 'social', 'consistency', 'risk'] as const;
export type Attr = (typeof ATTRS)[number];

export type SimPlayer = {
  id: number;
  name: string;
  /** Hidden attributes, 0..1 (displayed as 1–10). */
  attrs: Record<Attr, number>;
  allianceId: number | null;
};

export type DayLeaderMode = 'off' | 'after' | 'before';
export type MarkLine = 'last' | 'third' | 'half';
export type PointsMode = 'flat' | 'escalating' | 'escalating-final' | 'escalating-quarter' | 'rank-only';
export type AllianceLevel = 'none' | 'normal' | 'strong';

export type SimConfig = {
  /** Players demoted from the Main Match on days 1–4. */
  demote: [number, number, number, number];
  /** Players eliminated from the Ashylum on days 1–4. */
  eliminate: [number, number, number, number];
  dayLeader: DayLeaderMode;
  markLine: MarkLine;
  points: PointsMode;
  alliances: AllianceLevel;
  lifeline: boolean;
  /** Same player can't hold the privilege two days running (passes to rank 2). */
  leaderLock: boolean;
  /** Championship seats won through the Day 5 Main Match (the Ashylum Final adds one more). */
  finalMainSeats: number;
  /** Which Main Match games get scheduled: balanced draw, solo-skill heavy, or interactive-strategy heavy. */
  gameMix: GameMix;
  /** Model sensitivity: scales all luck/noise (1 = calibrated default). Not a design lever. */
  luck: number;
};
export type GameMix = 'balanced' | 'skill' | 'strategy';

export const BASELINE: SimConfig = {
  demote: [6, 5, 5, 5],
  eliminate: [2, 3, 4, 3],
  dayLeader: 'after',
  markLine: 'half',
  points: 'escalating-final',
  alliances: 'normal',
  lifeline: false,
  leaderLock: false,
  finalMainSeats: 4,
  gameMix: 'balanced',
  luck: 1,
};

export type Status = 'main' | 'ashylum' | 'eliminated' | 'finalist' | 'champion';

export type MainRow = { id: number; perf: number; rank: number; points: number; total: number; marked: boolean };
export type AshRow = { id: number; perf: number; rank: number; points: number; total: number; carry: boolean };
export type Candidate = { id: number; eligible: boolean; reason?: 'winner' | 'eliminated' | 'repeat' };
export type DlPickType = 'ally' | 'weakest' | 'strongest' | 'none';

export type DayLog = {
  day: number;
  mainGame: string;
  ashylumGame: string;
  main: MainRow[];
  dayLeader: number;
  privilegeHolder: number | null;
  demoted: number[];
  markedChecks: { id: number; survived: boolean }[];
  lifeline: { user: number; swappedWith: number } | null;
  ashylum: AshRow[];
  ashylumWinner: number | null;
  eliminated: number[];
  candidates: Candidate[];
  dlPick: number | null;
  dlPickType: DlPickType;
  carryOver: number[];
  totals: Record<number, number>;
  status: Record<number, Status>;
  // Day 5 only
  qualifiers?: number[];
  ashylumFinalWinner?: number | null;
  championship?: { id: number; perf: number; rank: number }[];
  champion?: number;
};

export type RunResult = {
  players: SimPlayer[];
  logs: DayLog[];
  champion: number;
  finalists: number[];
  eliminatedOn: Record<number, number>; // player -> day (6 = survived to championship)
  visitedAshylum: Set<number>;
  demotions: Record<number, number>;
  ashylumWins: Record<number, number>;
  dlPromotions: Record<number, number>;
  leadChanges: number;
  razorThin: number;
  eliminationsTotal: number;
  markedChecks: number;
  markedFails: number;
  lifelineUses: number;
  /** Day Leader picks of a player who would otherwise have been eliminated ('before' mode). */
  dlSaves: number;
  ashylumSizes: number[];
  dlPicks: { type: DlPickType; picked: number; sentBackNextDay: boolean | null }[];
};
