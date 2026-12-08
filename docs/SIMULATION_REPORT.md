# Simulation Report — v0.1 rules → v0.2 recommendations

**Setup.** 22 scenarios × 2,000 seeded games (44,000 games). 24 players with seven hidden attributes
(logic, memory, speed, strategy, social influence, consistency, risk tolerance), 5 days, the approved
v0.1 rules. Every scenario changes **one** factor from the baseline, except "Recommended", which
combines the changes proposed below. Raw tables: [`SIMULATION_DATA.md`](SIMULATION_DATA.md).
Interactive charts: **Simulation Lab** in the prototype (More → Simulation Lab).

Re-run: `npm run sim -- 2000`.

## Headline

| | Approved baseline | Recommended v0.2 |
|---|---:|---:|
| Tension index | 59 | **62** |
| Fairness index | 51 | **55** |
| Day-1 leader wins | 11.9% | **9.8%** |
| Points leader after Day 2 wins | 17.6% | **14.0%** |
| Champions who passed through the Ashylum | 33.9% | **36.8%** |
| Day-Leader promotee sent straight back | 62.1% | **52.1%** |
| Top-quartile players eliminated by Day 2 | 4.5% | **3.2%** |
| Alliance win lift | 1.25× | 1.21× |

## Recommended changes (v0.2)

1. **Mark Line: bottom third** (was bottom half). Bottom half sends 62% of promotees straight back, which
   makes the privilege feel pointless. Bottom third → 52%: still a real threat, no longer a near-certain return.
2. **Elimination quota 2-2-4-4** (was 2-3-4-3). Protects top talent from an unlucky early exit (4.5% → 3.2%)
   with the same tension. 1-2-4-5 protects even more (2.0%) but swells the Day 3 Ashylum to ~9 players.
3. **Day 5 qualification = Day 5 Main points + 25% of total** (was 50%). The single biggest lever: tension
   59 → 63 and fairness 51 → 55 on its own, while points from Days 1–4 still matter.
4. **Add the Lifeline** (spend 30 points once to escape demotion by swapping with the player above the line).
   Used ~1.7× per game; a meaningful decision. On its own it costs ~4 fairness points, so ship it only together
   with changes 1–3.
5. **Keep**: Day Leader picks *after* eliminations; escalating multipliers; reset Championship; no leader lock
   (it changed nothing measurable).

## Answers

**1. Is the Day Leader privilege too powerful?** No. Turning it off changes the top-quartile win rate by under
1 point. Its power is social: who you save and who notices. Picking *before* eliminations would be too strong
(1.8 would-be-eliminated players saved per game, alliance lift 1.32×), so keep "after".

**2. Can an Ashylum player realistically come back and win?** Yes. 74% of players are demoted at least once,
and 34–37% of champions passed through the Ashylum; ~12% won the Ashylum Final seat on Day 5.

**3. Do alliances dominate?** No. A 1.2–1.3× win lift for members (target ≤ 1.5×). Strong, disciplined alliances
reach 1.43×, so cap alliance chats at 5 and keep at least two solo-skill games in each 5-day schedule.

**4. Are points too forgiving or too punishing?** Slightly sticky. With full carry-over the Day-2 leader wins
19%. The 25% Day 5 weighting fixes this without making Days 1–4 meaningless.

**5. Which quota creates the best tension?** Quotas move *fairness* more than tension. Front-loading (4-4-2-2)
kills 10.6% of top talent by Day 2 (fairness 42). Back-loading is fairer; 2-2-4-4 is the balanced choice.

**6. What prevents early leaders becoming unbeatable?** The current system already does: placement points
normalized to pool size, ×1.0→×1.5 multipliers and a reset Championship. The Day-1 leader wins ~10–12%,
reaches the final ~40%, and the points lead changes ~2.1 times per game.

**7. Which mechanics create the most interesting decisions?** The **Day Leader pick** (leaders split ~45/41
between bringing back the weakest and the strongest, plus ~14% ally picks), the **Lifeline**, and **interactive
games**: strategists with low raw ability reach the final 19.8% of the time in a strategy-heavy mix vs 12.3% in a
skill-heavy one.

## Important caveat: skill dominance

In every rule variant the top skill quartile wins ~80% of games. No rule change moved this by more than 3 points.
Only **luck** does (luck ×1.5 → 70%; luck ×0.6 → 93%). In other words, a no-voting, performance-only format is
strongly meritocratic, and how open the game feels depends on **game design**: how much variance each match
has, and how many interactive and bluffing games the schedule contains. The luck level here is a modelling
assumption. Calibrate it with real playtest data before final balancing.

## Model notes

- Performance = weighted attributes + daily form (async life: work, sleep, network) + game noise. Consistency
  shrinks noise; risk tolerance raises mean *and* variance in risky games.
- Alliances: 4 founded by the most socially influential players; ~65% of players join one. Members get a
  coordination bonus in interactive games; Day Leaders promote an ally first with probability 0.6 (0.9 for strong alliances).
- Non-ally Day Leader picks: strategic leaders (probability ∝ strategy) bring back the least threatening
  (lowest-points) survivor; others pick the best Ashylum performer.
- **Tension index** = 30% lead changes + 20% razor-thin eliminations + 25% upset rate + 25% Ashylum champions.
  **Fairness index** = 45% top-quartile win rate in a 40–60% band + 30% bottom-half win share + 25% early top-talent survival.
