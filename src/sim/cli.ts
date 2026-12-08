/**
 * Run every scenario and write:
 *   src/sim/results.json      — consumed by the in-app Simulation Lab (instant charts)
 *   docs/SIMULATION_DATA.md   — raw metric tables
 *
 * Usage: npm run sim -- [runsPerScenario=2000]
 */
import { writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SCENARIOS, runScenario, type Metrics } from './montecarlo';

const runs = Number(process.argv[2] ?? 2000);
const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const out: { generatedAt: string; runsPerScenario: number; scenarios: { id: string; group: string; label: string; metrics: Metrics }[] } = {
  generatedAt: new Date().toISOString(),
  runsPerScenario: runs,
  scenarios: [],
};

const t0 = Date.now();
for (const s of SCENARIOS) {
  const metrics = runScenario(s.config, runs);
  out.scenarios.push({ id: s.id, group: s.group, label: s.label, metrics });
  console.log(
    `${s.id.padEnd(12)} tension ${String(metrics.tension).padStart(3)}  fairness ${String(metrics.fairness).padStart(3)}  ` +
      `Q1 win ${pct(metrics.winByQuartile[0])}  Q4 win ${pct(metrics.winByQuartile[3])}  D1 leader win ${pct(metrics.day1LeaderWin)}  ` +
      `champ via Ashylum ${pct(metrics.championVisitedAshylum)}  ally lift ${metrics.allianceWinLift.toFixed(2)}x`,
  );
}
console.log(`\n${SCENARIOS.length} scenarios × ${runs} runs = ${SCENARIOS.length * runs} games in ${((Date.now() - t0) / 1000).toFixed(1)}s`);

writeFileSync(resolve(root, 'src/sim/results.json'), JSON.stringify(out, null, 1));

const rows: [string, (m: Metrics) => string][] = [
  ['Tension index (0–100)', (m) => String(m.tension)],
  ['Fairness index (0–100)', (m) => String(m.fairness)],
  ['Win % — skill Q1 (top)', (m) => pct(m.winByQuartile[0])],
  ['Win % — skill Q2', (m) => pct(m.winByQuartile[1])],
  ['Win % — skill Q3', (m) => pct(m.winByQuartile[2])],
  ['Win % — skill Q4 (bottom)', (m) => pct(m.winByQuartile[3])],
  ['Day-1 leader wins', (m) => pct(m.day1LeaderWin)],
  ['Day-1 leader reaches final', (m) => pct(m.day1LeaderFinal)],
  ['Points leader after Day 2 wins', (m) => pct(m.day2PointsLeaderWin)],
  ['Champion passed through Ashylum', (m) => pct(m.championVisitedAshylum)],
  ['Champion won via Ashylum Final seat', (m) => pct(m.championWonAshylumFinal)],
  ['Demoted ≥1 time (per player)', (m) => pct(m.demotedAtLeastOnce)],
  ['Ashylum visitor → final', (m) => pct(m.comebackFinalRate)],
  ['Ashylum visitor → champion', (m) => pct(m.comebackWinRate)],
  ['DL-promoted → final', (m) => pct(m.dlPromotedFinal)],
  ['DL-promoted → champion', (m) => pct(m.dlPromotedWin)],
  ['DL-promoted sent straight back', (m) => pct(m.dlSentBack)],
  ['DL picks: ally / weakest / strongest', (m) => `${pct(m.dlPickTypes.ally ?? 0)} / ${pct(m.dlPickTypes.weakest ?? 0)} / ${pct(m.dlPickTypes.strongest ?? 0)}`],
  ['Alliance win lift (× solo)', (m) => m.allianceWinLift.toFixed(2)],
  ['Underdog strategists → final', (m) => pct(m.underdogFinal)],
  ['Low raw + low craft → final', (m) => pct(m.lowBothFinal)],
  ['Top-quartile players out by Day 2', (m) => pct(m.topQuartileOutByDay2)],
  ['Cumulative lead changes / game', (m) => m.leadChanges.toFixed(2)],
  ['Razor-thin eliminations', (m) => pct(m.razorThinShare)],
  ['Marked players sent back', (m) => pct(m.markedFailRate)],
  ['Lifeline uses / game', (m) => m.lifelineUsesPerRun.toFixed(2)],
  ['DL saves from elimination / game', (m) => m.dlSavesPerRun.toFixed(2)],
  ['Avg Ashylum size D1–D4', (m) => m.ashylumSizeByDay.map((n) => n.toFixed(1)).join(' · ')],
];
let md = `# Simulation data\n\nGenerated ${out.generatedAt} · ${runs} seeded runs per scenario · 24 players · 5 days.\n\nRe-generate with \`npm run sim -- ${runs}\`.\n\n`;
const groups = [...new Set(SCENARIOS.map((s) => s.group))];
for (const g of groups.filter((g) => g !== 'Baseline')) {
  if (g === 'Recommended') continue;
  const cols = out.scenarios.filter((s) => s.group === g || s.id === 'baseline');
  md += `## ${g}\n\n| Metric | ${cols.map((c) => c.label).join(' | ')} |\n|---|${cols.map(() => '---:').join('|')}|\n`;
  for (const [name, f] of rows) md += `| ${name} | ${cols.map((c) => f(c.metrics)).join(' | ')} |\n`;
  md += '\n';
}
{
  const cols = out.scenarios.filter((s) => s.id === 'baseline' || s.id === 'recommended');
  let rec = `## Baseline vs. recommended\n\n| Metric | ${cols.map((c) => c.label).join(' | ')} |\n|---|${cols.map(() => '---:').join('|')}|\n`;
  for (const [name, f] of rows) rec += `| ${name} | ${cols.map((c) => f(c.metrics)).join(' | ')} |\n`;
  md = md.replace('## ', rec + '\n## ');
}
writeFileSync(resolve(root, 'docs/SIMULATION_DATA.md'), md);
console.log('Wrote src/sim/results.json and docs/SIMULATION_DATA.md');

function pct(x: number) {
  return `${(x * 100).toFixed(1)}%`;
}
