import type { Attr } from './types';

export type GameDef = {
  id: string;
  name: string;
  nameHi: string;
  kind: 'main' | 'ashylum' | 'championship';
  /** Attribute weights, should sum to ~1. */
  weights: Partial<Record<Attr, number>>;
  /** Base noise (luck) in the performance score. */
  noise: number;
  /** Outcome depends on other players' choices; alliances can coordinate. */
  interactive: boolean;
  /** Risk tolerance raises both the expected score and the variance. */
  risky: boolean;
  blurb: string;
};

export const MAIN_GAMES: GameDef[] = [
  { id: 'sealed-bid', name: 'Sealed Bid Vault', nameHi: 'सील बोली तिजोरी', kind: 'main', weights: { strategy: 0.5, logic: 0.2, risk: 0.15, consistency: 0.15 }, noise: 0.14, interactive: true, risky: true, blurb: '100 chips, 5 lots with hidden values. Outbid the field — or let them overpay.' },
  { id: 'lonely-number', name: 'Lonely Number', nameHi: 'अकेला अंक', kind: 'main', weights: { strategy: 0.55, social: 0.25, logic: 0.2 }, noise: 0.16, interactive: true, risky: false, blurb: 'Pick 1–30. The highest number nobody else picked wins.' },
  { id: 'two-thirds', name: 'Two-Thirds Oracle', nameHi: 'दो-तिहाई भविष्यवक्ता', kind: 'main', weights: { strategy: 0.6, logic: 0.3, social: 0.1 }, noise: 0.12, interactive: true, risky: false, blurb: 'Guess ⅔ of the average guess. Read the room, not the math.' },
  { id: 'trust-ledger', name: 'Trust Ledger', nameHi: 'भरोसे का खाता', kind: 'main', weights: { social: 0.4, strategy: 0.4, consistency: 0.2 }, noise: 0.13, interactive: true, risky: false, blurb: 'Cooperate or betray every player. Your ledger is public after the reveal.' },
  { id: 'logic-lock', name: 'Logic Lock', nameHi: 'तर्क ताला', kind: 'main', weights: { logic: 0.6, speed: 0.2, consistency: 0.2 }, noise: 0.08, interactive: false, risky: false, blurb: 'Crack a 4-symbol code in the fewest guesses.' },
  { id: 'memory-vault', name: 'Memory Vault', nameHi: 'स्मृति तिजोरी', kind: 'main', weights: { memory: 0.6, speed: 0.2, consistency: 0.2 }, noise: 0.08, interactive: false, risky: false, blurb: 'Grids flash once. Rebuild them. One attempt.' },
  { id: 'risk-ladder', name: 'Risk Ladder', nameHi: 'जोखिम सीढ़ी', kind: 'main', weights: { strategy: 0.4, risk: 0.4, consistency: 0.2 }, noise: 0.2, interactive: false, risky: true, blurb: 'Climb for more or bank what you have. Every rung can break.' },
  { id: 'cipher-room', name: 'Cipher Room', nameHi: 'सिफर कक्ष', kind: 'main', weights: { logic: 0.4, speed: 0.4, memory: 0.2 }, noise: 0.08, interactive: false, risky: false, blurb: 'Chained ciphers against the clock.' },
];

export const ASHYLUM_GAMES: GameDef[] = [
  { id: 'last-light', name: 'Last Light', nameHi: 'आख़िरी रोशनी', kind: 'ashylum', weights: { memory: 0.6, consistency: 0.4 }, noise: 0.1, interactive: false, risky: false, blurb: 'A sequence grows until you break.' },
  { id: 'blackout-maze', name: 'Blackout Maze', nameHi: 'अंधेरी भूलभुलैया', kind: 'ashylum', weights: { memory: 0.5, speed: 0.3, logic: 0.2 }, noise: 0.1, interactive: false, risky: false, blurb: 'See the maze once. Walk it in darkness.' },
  { id: 'debt-spiral', name: 'Debt Spiral', nameHi: 'कर्ज़ का भंवर', kind: 'ashylum', weights: { strategy: 0.5, risk: 0.3, logic: 0.2 }, noise: 0.16, interactive: false, risky: true, blurb: 'Start in debt. Lowest debt at the end survives.' },
  { id: 'executioner', name: "Executioner's Puzzle", nameHi: 'जल्लाद की पहेली', kind: 'ashylum', weights: { logic: 0.7, strategy: 0.3 }, noise: 0.09, interactive: false, risky: false, blurb: 'One puzzle. Every hint costs you.' },
  { id: 'survival-auction', name: 'Survival Auction', nameHi: 'जीवन नीलामी', kind: 'ashylum', weights: { strategy: 0.6, social: 0.2, risk: 0.2 }, noise: 0.15, interactive: true, risky: true, blurb: 'Bid survival tokens. The lowest bidder stands closest to the exit.' },
];

export const CHAMPIONSHIP_GAME: GameDef = {
  id: 'final-ledger',
  name: 'The Final Ledger',
  nameHi: 'अंतिम खाता',
  kind: 'championship',
  weights: { logic: 0.2, memory: 0.15, speed: 0.1, strategy: 0.3, consistency: 0.15, risk: 0.1 },
  noise: 0.1,
  interactive: true,
  risky: false,
  blurb: 'Four rounds: bid, deduce, remember, risk. One champion.',
};
