# Ashylum — The 5-Day Game

An asynchronous, no-voting survival-strategy competition for 24 players over 5 days.
Players compete daily in a **Main Match**; the bottom group falls into the **Ashylum**,
where they fight to return or be eliminated. The daily **Day Leader** must bring one
Ashylum player back — marked.

## Run it

```bash
npm install
npm run dev
```

Open the printed URL. To try it on your phone, use the `Network` address on the same Wi-Fi.

| Command | What it does |
|---|---|
| `npm run dev` | Clickable prototype (React + TypeScript + Tailwind + Framer Motion) |
| `npm run sim -- 2000` | Runs every balance scenario (2,000 games each), writes `src/sim/results.json` + `docs/SIMULATION_DATA.md` |
| `npm run build` | Type-check and production build |

## What's inside

- **Prototype screens**: Landing & registration · Player dashboard · Main Match (playable *Lonely Number* and *Memory Vault*) · Ashylum Match (playable *Last Light*) · Daily results reveal · Day Leader ceremony · Chat (lobby, alliances, DMs, game groups, voice-note placeholders, reactions, quiet period) · Host console · Rulebook · Simulation Lab.
- **Day picker** (top bar) jumps between Days 1–5. Every standing, demotion, elimination and Day Leader pick comes from the real rules engine run with a fixed seed, so the storyline is consistent and follows the rules.
- **English / हिंदी** toggle in the top bar.
- **Rules engine & simulation** in `src/sim/` (pure TypeScript, shared by the prototype, the CLI and an in-browser Web Worker).

## Docs

- [`docs/GAME_DESIGN.md`](docs/GAME_DESIGN.md): approved design (v0.1)
- [`docs/SIMULATION_REPORT.md`](docs/SIMULATION_REPORT.md): findings, answers and v0.2 balance recommendations
- [`docs/SIMULATION_DATA.md`](docs/SIMULATION_DATA.md): raw metric tables

## Status

Phase 1 (prototype + simulation) is complete. Next: approve the visuals and the v0.2 balance changes, then the production architecture proposal.
