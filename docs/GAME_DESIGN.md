# Ashylum — Design Pack v0.1

> Status: **draft, awaiting approval.** Working title "Ashylum". Bilingual UI (English default / हिंदी toggle).

## 1. Rule summary — conflicts & gaps

**Core loop:** 24 players, 5 days, async. Daily Main Match → bottom group demoted to the Ashylum →
Ashylum winner promoted, lowest eliminated → Day Leader (Main #1) must promote one more Ashylum player.
No voting. Day 5 = Main Match + Ashylum Final + Championship.

| # | Issue | Proposed resolution |
|---|---|---|
| 1 | **Marked rule is toothless.** Last place is already demoted, so "last → back to Ashylum" adds nothing. | **Mark Line**: a marked player is sent back if they finish in the **bottom half** of the Main pool. Simulation compares "last / bottom ⅓ / bottom ½". |
| 2 | **When does the Ashylum play?** In parallel with Main, demoted players wait a full day. | **Two windows per day**: Main (daytime) → Ashylum (evening). Each day fully resolves. |
| 3 | **Demotion by today's score or cumulative?** | **Today's Main rank.** Cumulative is for tiebreaks, final eligibility, Lifeline currency. |
| 4 | **Day Leader picks before or after Ashylum eliminations?** Before = saving people from death (very strong). | **After** — picks from Ashylum survivors excluding the winner. Simulation tests "before" too. |
| 5 | "Can't promote themselves" can never occur (Day Leader is in Main). | Keep as a server-side validation only. |
| 6 | "Same player two days in a row" is ambiguous (per-leader vs. global). | **Global**: no player can be Day Leader-promoted on consecutive days. |
| 7 | Zero eligible candidates possible on Days 3–4. | Privilege converts to **+15 pts** for the Day Leader. |
| 8 | Marked status on Day 5 (from Day 4 promotee) is undefined. | If they miss Main qualification, they enter the Ashylum Final with a **−10% score handicap**. |
| 9 | Async = grinding / outside help risk. | Skill games: **single attempt, timer starts on open, per-player seeds**. Strategy games (bids etc.): **editable until deadline**. |
| 10 | Quiet period scope. | **Public lobby read-only** (host posts only) 60 min before each reveal; private chats stay open. |

## 2. Daily structure (IST)

| Time | Phase |
|---|---|
| 06:00–17:00 | **Main Match** window (play anytime, one final submission) |
| 17:00–18:00 | Quiet period (lobby muted) |
| 18:00 | Main results + demotions |
| 18:00–22:00 | **Ashylum Match** (shorter, intense) |
| 22:00–22:30 | Quiet period |
| 22:30 | Ashylum results: winner promoted, eliminations |
| 22:30–23:00 | **Day Leader ceremony** (auto-pick top eligible survivor if no choice in 30 min) |

Day 5: Main 06:00–14:00 → Ashylum Final 15:00–18:00 → **Championship** 19:30–21:00 (live window) → Crowning 21:30.

## 3. Elimination schedule (24 players)

| Day | Main pool | Demoted | Ashylum size* | Promoted (winner + DL) | Eliminated | Carry-over | Alive after |
|---|---|---|---|---|---|---|---|
| 1 | 24 | 6 | 6 | 2 | **2** | 2 | 22 |
| 2 | 20 | 5 | 7 | 2 | **3** | 2 | 19 |
| 3 | 17 | 5 | 7 | 2 | **4** | 1 | 15 |
| 4 | 14 | 5 | 6 | 2 | **3** | 1 | 12 |
| 5 | 11 | — | 8 | — | **7** | — | **5 finalists → 1 champion** |

\*Ashylum = newly demoted + carry-over survivors (who sit out the next Main Match).

**Day 5:** Top 4 by *Final Qualifier Score* (Day-5 Main points + 50% of cumulative) qualify for the
Championship. Main ranks 5–11 (7) + 1 carry-over play the **Ashylum Final** → winner takes **seat 5**,
the other 7 are eliminated. Day Leader privilege disabled. No tanking incentive: everyone outside top 4
gets the Ashylum Final.

Tension curve 2 → 3 → 4 → 3 peaks on Day 3. Simulation also tests flat (3/3/3/3) and back-loaded (1/2/4/5).

## 4. Points system

- **Main placement:** `100 × (N − rank) / (N − 1)` — 1st = 100, last = 0, normalized to pool size.
- **Day multipliers:** ×1.0, 1.0, 1.2, 1.2, 1.5 — late days matter more (anti-snowball).
- **Ashylum Match:** 40 → 0 by rank × day multiplier (capped below Main, so demotion always costs).
- Carry-over Ashylum players earn no Main points that day.
- **Day Leader:** +10. **Redemption** (marked player survives Mark Line): +10. **No-show:** last place + −20; second no-show = elimination.
- **Lifeline** (optional, simulated): once per game, a player in the demotion zone may spend **30 cumulative points** to swap with the player just above the line.
- **Tiebreak:** in-game metric (time/accuracy) → cumulative points → earlier submission.
- **Advantages are earned by events, not by rank** — e.g. Ashylum winner gets an *Insight* token (sees the next Main game type 1 hour early).

## 5. Day Leader promotion rules

1. Day Leader = **Main Match rank 1** that day (tiebreaks apply).
2. **Must** promote exactly one Ashylum survivor — not the Ashylum winner, not eliminated, not self, not the player Day Leader-promoted the previous day.
3. **Hold-to-confirm** (2 s) after a consequence preview: chosen player is marked; Mark Line shown.
4. Promoted player rejoins Main next day **marked** — finishing below the Mark Line (bottom half) sends them straight back to the Ashylum.
5. No choice in 30 min → auto-promote highest-scoring eligible survivor. No eligible players → +15 pts instead.
6. Disabled on Day 5.
7. *Optional (simulated):* same player can't hold the privilege two days running — it passes to rank 2.

## 6. Games

### Main Match (8)

| # | Game | Skills | Interaction |
|---|---|---|---|
| 1 | **Sealed Bid Vault** — 100 chips across 5 lots with hidden values | Risk, strategy | Field-dependent |
| 2 | **Lonely Number** — pick 1–30; highest unique number scores | Strategy, reading | Alliance coordination |
| 3 | **Two-Thirds Oracle** — guess ⅔ of the average | Strategy | Field-dependent |
| 4 | **Trust Ledger** — cooperate / betray round-robin | Social, strategy | Alliance loyalty tested |
| 5 | **Logic Lock** — crack a code in fewest guesses | Logic | Solo, per-player seed |
| 6 | **Memory Vault** — growing grids & sequences | Memory, speed | Solo, single attempt |
| 7 | **Risk Ladder** — climb or bank; each step can fail | Risk tolerance | Solo |
| 8 | **Cipher Room** — chained cipher decoding, timed | Logic, speed | Solo, per-player seed |

### Ashylum Match (5)

1. **Last Light** — growing memory sequence until failure.
2. **Blackout Maze** — memorize, then navigate in darkness.
3. **Debt Spiral** — start in debt; lowest debt at the end wins.
4. **Executioner's Puzzle** — one hard logic puzzle; every hint costs points.
5. **Survival Auction** — bid survival tokens; the lowest bidder risks the bottom.

## 7. Visual plan

**Direction:** premium Korean survival-show — not casual mobile.
Background `#0A0A0C`, surfaces `#131318`. Gold `#D4AF37` (leader, promotion), red `#E5383B`
(danger, elimination), electric blue `#2E9BFF` (system, timers). Type: Bebas Neue / Oswald (numerals,
timers), Inter (body), Noto Sans Devanagari (Hindi). Letterboxed reveals, monospaced countdowns,
single-spotlight ceremonies.

**Ashylum theme:** `#050506` + deep crimson `#8B0000`, film grain, heavy vignette, slow red scanline,
faint flicker, desaturated imagery, all-caps copy.

| # | Screen | Key components (mobile-first) | Motion |
|---|---|---|---|
| 1 | Landing / Entry | Title lockup, entry criteria, 3-step join (name → avatar → rules oath), swipeable rules cards, EN/हिं toggle | Gold light-sweep title |
| 2 | Dashboard | Day X/5 + big countdown, rank & points (±delta), Main/Ashylum chips, advantage/penalty badges, top-5, chat FAB | Number roll-ups; countdown pulses red under 1 h |
| 3 | Main Match | Briefing → rules → playable game (prototype: Lonely Number + Memory Vault) → hold-to-submit → sealed confirmation → result reveal | Envelope seal; card-flip reveal |
| 4 | Ashylum Match | "DEMOTED" banner, elimination-risk meter, Ashylum leaderboard, comeback paths, playable game | Crimson bleed-in; heartbeat risk meter |
| 5 | Daily Results | Main ranking with point deltas, red demotion line, demoted list, Ashylum results, promoted, eliminated (desaturate), overall standings | Staggered bottom-up row reveal; elimination stamp |
| 6 | Day Leader Privilege | Crown intro, candidate cards (form sparkline, points, days in Ashylum), ineligible greyed with reason, consequence preview, hold-to-confirm ring | Black-out → letterbox → gold spotlight → "DAY LEADER" gold foil → chosen card flips crimson→gold, chains shatter, "RETURNED · MARKED" stamp |
| 7 | Chat | Lobby / Alliances / DMs / Game groups; text, voice-note waveform placeholder, emoji picker, long-press reactions, quiet-period lock bar | Slide-in messages; lock bar drop |
| 8 | Admin / Host | Player table, match controls (start/pause/end), per-day quota editor, live submission feed, force results, announcement composer, Day Leader override | Desktop-first, collapses on mobile |

Dummy data: 24 players. Prototype includes a **"Jump to Day N" control** to view every state.

## 8. Simulation plan

Pure TypeScript engine (`src/sim/`), runnable in the browser (Web Worker) and via `npm run sim`.

- **Players:** 7 hidden attributes (1–10, normal distribution): logic, memory, speed, strategy, social influence, consistency, risk tolerance.
- **Scoring:** each game has attribute weights (e.g. Logic Lock = 0.6 logic + 0.2 speed + 0.2 consistency). Performance = weighted skill + noise; consistency shrinks noise; risk tolerance widens variance in risk games.
- **Alliances:** 3–5 groups of 3–5, seeded by social influence. Coordination bonus in interactive games (scaled by strategy); Day Leader promotes an ally with probability *p*.
- **Scenarios** (5,000 seeded runs each):
  - Day Leader: off / after eliminations / before eliminations
  - Mark Line: last / bottom ⅓ / bottom ½
  - Quotas: 2-3-4-3 / 3-3-3-3 / 1-2-4-5
  - Points: flat / escalating / escalating + 50% cumulative on Day 5
  - Alliances: none / normal / strong
  - Lifeline: on / off
- **Metrics:** survival curve, average points, win % by skill tier, demotion & promotion frequency, Ashylum comeback rate, Day-1-leader win rate, alliance win lift, bottom-half-skill finalist rate, lead changes, **tension index** (score gap around the demotion line).
- **Health targets:** top skill decile wins 25–40% · Day-1 leader wins ≤ 25% · champions who visited the Ashylum 15–30% · bottom-half-skill finalists ≥ 10% · alliance win lift ≤ 1.5×.
- **Charts (Recharts):** survival curves, win % by skill tier, comeback funnel, quota × tension heatmap, Day-1-leader fate, alliance size vs. win.

Prototype stack: Vite + React + TypeScript + Tailwind + Framer Motion + Recharts. Mock data, local state only. Run with `npm install && npm run dev`.

## 9. Open questions for approval

1. Two windows per day (Main daytime, Ashylum evening), carry-overs skip next Main?
2. Mark Line = bottom half (instead of literal last)?
3. Day Leader picks after Ashylum eliminations?
4. Title "Ashylum" — Hindi spelling?
