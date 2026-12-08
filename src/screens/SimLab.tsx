import { motion } from 'framer-motion';
import { useMemo, useRef, useState, type ReactNode } from 'react';
import { Bar, BarChart, CartesianGrid, LabelList, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import results from '../sim/results.json';
import { SCENARIOS, type Metrics } from '../sim/montecarlo';
import { useT } from '../i18n';

/* Chart roles — validated with the dataviz palette checker on surface #131318 (dark): all checks pass. */
const SERIES = ['#d28e05', '#338ced', '#e76624', '#00a888'];
const TEXT2 = '#9c9c9c';
const GRID = 'rgba(255,255,255,0.06)';
const Q_LABELS = ['Q1 · top skill', 'Q2', 'Q3', 'Q4 · bottom'];

type Row = { id: string; group: string; label: string; metrics: Metrics };
const BASE: Row[] = (results as { scenarios: Row[] }).scenarios;
const pct = (x: number, d = 0) => `${(x * 100).toFixed(d)}%`;

export default function SimLab() {
  const { tx } = useT();
  const [rows, setRows] = useState<Row[]>(BASE);
  const [sel, setSel] = useState('recommended');
  const [runs, setRuns] = useState(1000);
  const [progress, setProgress] = useState<number | null>(null);
  const [table, setTable] = useState(false);
  const worker = useRef<Worker | null>(null);
  const baseline = rows.find((r) => r.id === 'baseline')!;
  const cur = rows.find((r) => r.id === sel) ?? baseline;
  const m = cur.metrics;
  const b = baseline.metrics;
  const groups = useMemo(() => [...new Set(rows.map((r) => r.group))], [rows]);

  const runLive = () => {
    const scenario = SCENARIOS.find((s) => s.id === sel);
    if (!scenario) return;
    worker.current?.terminate();
    const w = new Worker(new URL('../sim/worker.ts', import.meta.url), { type: 'module' });
    worker.current = w;
    setProgress(0);
    w.onmessage = (e) => {
      if (e.data.type === 'progress') setProgress(e.data.done / runs);
      else {
        setRows((rs) => rs.map((r) => (r.id === sel ? { ...r, metrics: e.data.metrics } : r)));
        setProgress(null);
        w.terminate();
      }
    };
    w.postMessage({ config: scenario.config, runs, seedBase: Math.floor(Math.random() * 1e6) });
  };

  const winData = Q_LABELS.map((q, i) => ({ q, Baseline: +(b.winByQuartile[i] * 100).toFixed(1), Selected: +(m.winByQuartile[i] * 100).toFixed(1) }));
  const survival = m.survivalByQuartile.map((row, d) => ({ day: d === 0 ? 'Start' : d === 5 ? 'Final' : `Day ${d}`, ...Object.fromEntries(row.map((v, i) => [Q_LABELS[i], +(v * 100).toFixed(1)])) }));
  const compare = rows.map((r) => ({ name: r.label, Tension: r.metrics.tension, Fairness: r.metrics.fairness }));
  const funnel = [
    { k: tx('Demoted at least once', 'कम से कम एक बार नीचे'), v: +(m.demotedAtLeastOnce * 100).toFixed(1) },
    { k: tx('Ashylum visitor → final', 'ऐशाइलम → फ़ाइनल'), v: +(m.comebackFinalRate * 100).toFixed(1) },
    { k: tx('DL-promoted → final', 'नेता द्वारा वापसी → फ़ाइनल'), v: +(m.dlPromotedFinal * 100).toFixed(1) },
    { k: tx('Champions who visited Ashylum', 'ऐशाइलम से गुज़रे चैंपियन'), v: +(m.championVisitedAshylum * 100).toFixed(1) },
  ];
  const picks = [
    { k: tx('Ally', 'साथी'), v: +((m.dlPickTypes.ally ?? 0) * 100).toFixed(1) },
    { k: tx('Weakest (least threat)', 'सबसे कमज़ोर'), v: +((m.dlPickTypes.weakest ?? 0) * 100).toFixed(1) },
    { k: tx('Strongest performer', 'सबसे मज़बूत'), v: +((m.dlPickTypes.strongest ?? 0) * 100).toFixed(1) },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="label">{tx('Strategy simulation', 'रणनीति सिमुलेशन')}</div>
          <h1 className="display text-4xl">{tx('Simulation Lab', 'सिमुलेशन लैब')}</h1>
          <p className="mt-1 max-w-2xl text-sm text-zinc-400">
            {BASE.length} {tx('scenarios', 'परिदृश्य')} × {(results as { runsPerScenario: number }).runsPerScenario.toLocaleString()} {tx('seeded games each · 24 players with hidden skills · 5 days · the same rules engine that drives this prototype.', 'खेल प्रत्येक · 24 खिलाड़ी · 5 दिन।')}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <select value={runs} onChange={(e) => setRuns(+e.target.value)} className="rounded-lg border border-white/10 bg-black/40 px-2 py-2 text-sm">
            {[1000, 2000, 5000].map((n) => <option key={n} value={n}>{n.toLocaleString()} runs</option>)}
          </select>
          <button className="btn-volt" disabled={progress !== null} onClick={runLive}>
            {progress !== null ? `${Math.round(progress * 100)}%` : tx('Re-run in browser', 'ब्राउज़र में चलाएँ')}
          </button>
        </div>
      </div>

      {/* Scenario picker */}
      <div className="card space-y-2 p-3">
        {groups.map((g) => (
          <div key={g} className="flex flex-wrap items-center gap-1.5">
            <span className="label w-28 shrink-0">{g}</span>
            {rows.filter((r) => r.group === g).map((r) => (
              <button key={r.id} onClick={() => setSel(r.id)} className={`chip ${sel === r.id ? 'border-gold bg-gold/15 text-gold' : 'border-white/10 text-zinc-400 hover:text-zinc-200'}`}>
                {r.label}
              </button>
            ))}
          </div>
        ))}
      </div>

      {/* Hero tiles */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Tile label={tx('Tension index', 'तनाव सूचकांक')} value={m.tension} base={b.tension} fmt={(x) => String(x)} />
        <Tile label={tx('Fairness index', 'निष्पक्षता')} value={m.fairness} base={b.fairness} fmt={(x) => String(x)} />
        <Tile label={tx('Day-1 leader wins', 'दिन-1 नेता जीता')} value={m.day1LeaderWin} base={b.day1LeaderWin} fmt={(x) => pct(x, 1)} lowerBetter />
        <Tile label={tx('Champion via Ashylum', 'ऐशाइलम से चैंपियन')} value={m.championVisitedAshylum} base={b.championVisitedAshylum} fmt={(x) => pct(x, 1)} />
        <Tile label={tx('Alliance win lift', 'गठबंधन बढ़त')} value={m.allianceWinLift} base={b.allianceWinLift} fmt={(x) => `${x.toFixed(2)}×`} lowerBetter />
        <Tile label={tx('Underdog strategists → final', 'कम कौशल रणनीतिकार → फ़ाइनल')} value={m.underdogFinal} base={b.underdogFinal} fmt={(x) => pct(x, 1)} />
      </div>

      <div className="flex justify-end">
        <button className="text-xs text-zinc-400 underline-offset-4 hover:underline" onClick={() => setTable((t) => !t)}>{table ? tx('Show charts', 'चार्ट दिखाएँ') : tx('Show as table', 'तालिका दिखाएँ')}</button>
      </div>

      {table ? (
        <MetricTable sel={cur} base={baseline} />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          <ChartCard title={tx('Win probability by skill quartile', 'कौशल के अनुसार जीत की संभावना')} note={tx('Six players per quartile. A perfectly random game would give 25% each.', 'हर चौथाई में छह खिलाड़ी।')}>
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={winData} margin={{ top: 18, right: 8, left: -14, bottom: 0 }} barGap={2}>
                <CartesianGrid vertical={false} stroke={GRID} />
                <XAxis dataKey="q" tick={{ fill: TEXT2, fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis unit="%" tick={{ fill: TEXT2, fontSize: 11 }} axisLine={false} tickLine={false} domain={[0, 100]} />
                <Tooltip content={<Tip unit="%" />} cursor={{ fill: 'rgba(255,255,255,0.04)' }} />
                <Legend wrapperStyle={{ fontSize: 11, color: TEXT2 }} iconType="circle" iconSize={8} />
                <Bar dataKey="Baseline" fill={SERIES[1]} radius={[4, 4, 0, 0]} maxBarSize={28} />
                <Bar dataKey="Selected" name={cur.label} fill={SERIES[0]} radius={[4, 4, 0, 0]} maxBarSize={28}>
                  <LabelList dataKey="Selected" position="top" formatter={(v: unknown) => `${v}%`} style={{ fill: '#efefef', fontSize: 10 }} />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>

          <ChartCard title={tx('Survival curve by skill quartile', 'कौशल के अनुसार बचे खिलाड़ी')} note={tx('Share of each quartile still alive after each day; "Final" = reached the Championship.', 'हर दिन के बाद बचे खिलाड़ियों का हिस्सा।')}>
            <ResponsiveContainer width="100%" height={240}>
              <LineChart data={survival} margin={{ top: 10, right: 70, left: -14, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke={GRID} />
                <XAxis dataKey="day" tick={{ fill: TEXT2, fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis unit="%" tick={{ fill: TEXT2, fontSize: 11 }} axisLine={false} tickLine={false} domain={[0, 100]} />
                <Tooltip content={<Tip unit="%" />} cursor={{ stroke: 'rgba(255,255,255,0.2)' }} />
                <Legend wrapperStyle={{ fontSize: 11, color: TEXT2 }} iconType="circle" iconSize={8} />
                {Q_LABELS.map((q, i) => (
                  <Line key={q} type="monotone" dataKey={q} stroke={SERIES[i]} strokeWidth={2} dot={{ r: 3, strokeWidth: 0, fill: SERIES[i] }} activeDot={{ r: 5, stroke: '#131318', strokeWidth: 2 }}>
                    <LabelList dataKey={q} content={(p) => <EndLabel {...(p as EndLabelProps)} last={survival.length - 1} text={q.split(' ')[0]} />} />
                  </Line>
                ))}
              </LineChart>
            </ResponsiveContainer>
          </ChartCard>

          <ChartCard title={tx('Tension vs. fairness, every scenario', 'हर परिदृश्य: तनाव बनाम निष्पक्षता')} note={tx('Both indexes are 0–100 composites (definitions in docs/SIMULATION_REPORT.md).', 'दोनों 0–100 सूचकांक।')} className="lg:col-span-2">
            <ResponsiveContainer width="100%" height={Math.max(320, compare.length * 26)}>
              <BarChart data={compare} layout="vertical" margin={{ top: 0, right: 24, left: 8, bottom: 0 }} barGap={2} barCategoryGap={6}>
                <CartesianGrid horizontal={false} stroke={GRID} />
                <XAxis type="number" domain={[0, 100]} tick={{ fill: TEXT2, fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="name" width={170} interval={0} tick={(props) => <CatTick x={Number(props.x)} y={Number(props.y)} payload={props.payload as { value: string }} selected={cur.label} />} axisLine={false} tickLine={false} />
                <Tooltip content={<Tip />} cursor={{ fill: 'rgba(255,255,255,0.04)' }} />
                <Legend wrapperStyle={{ fontSize: 11, color: TEXT2 }} iconType="circle" iconSize={8} />
                <Bar dataKey="Tension" fill={SERIES[2]} radius={[0, 4, 4, 0]} maxBarSize={9} />
                <Bar dataKey="Fairness" fill={SERIES[3]} radius={[0, 4, 4, 0]} maxBarSize={9} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>

          <ChartCard title={tx('The comeback funnel', 'वापसी का रास्ता')} note={tx('Base rate for reaching the final: 5 of 24 = 20.8%.', 'फ़ाइनल की आधार दर: 20.8%।')}>
            <SingleBars data={funnel} color={SERIES[1]} />
          </ChartCard>

          <ChartCard title={tx('What Day Leaders choose', 'नेता किसे चुनते हैं')} note={tx('Modelled behaviour: allies first, else strategic leaders bring back the least threatening player.', 'मॉडल व्यवहार।')}>
            <SingleBars data={picks} color={SERIES[0]} />
            <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
              <Mini label={tx('Sent straight back', 'सीधे वापस')} value={pct(m.dlSentBack)} />
              <Mini label={tx('Promotee → final', 'फ़ाइनल')} value={pct(m.dlPromotedFinal)} />
              <Mini label={tx('Promotee → champion', 'चैंपियन')} value={pct(m.dlPromotedWin, 1)} />
            </div>
          </ChartCard>
        </div>
      )}

      <Answers />
    </div>
  );
}

function Tile({ label, value, base, fmt, lowerBetter }: { label: string; value: number; base: number; fmt: (x: number) => string; lowerBetter?: boolean }) {
  const d = value - base;
  const good = lowerBetter ? d < 0 : d > 0;
  const same = Math.abs(d) < (value > 2 ? 0.5 : 0.005);
  return (
    <div className="card p-3">
      <div className="label leading-tight">{label}</div>
      <div className="display mt-2 text-4xl text-zinc-100">{fmt(value)}</div>
      <div className={`text-[11px] ${same ? 'text-zinc-500' : good ? 'text-emerald-400' : 'text-blood'}`}>{same ? '= baseline' : `${d > 0 ? '▲' : '▼'} ${fmt(Math.abs(d))} vs baseline`}</div>
    </div>
  );
}

function ChartCard({ title, note, children, className = '' }: { title: string; note?: string; children: ReactNode; className?: string }) {
  return (
    <motion.section initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className={`card p-4 ${className}`}>
      <div className="text-sm font-semibold text-zinc-100">{title}</div>
      {note && <div className="mb-3 text-[11px] text-zinc-500">{note}</div>}
      {children}
    </motion.section>
  );
}

function SingleBars({ data, color }: { data: { k: string; v: number }[]; color: string }) {
  return (
    <ResponsiveContainer width="100%" height={data.length * 44 + 10}>
      <BarChart data={data} layout="vertical" margin={{ top: 0, right: 48, left: 0, bottom: 0 }}>
        <XAxis type="number" domain={[0, 100]} hide />
        <YAxis type="category" dataKey="k" width={180} tick={{ fill: TEXT2, fontSize: 11 }} axisLine={false} tickLine={false} />
        <Tooltip content={<Tip unit="%" />} cursor={{ fill: 'rgba(255,255,255,0.04)' }} />
        <Bar dataKey="v" name="Share" fill={color} radius={[0, 4, 4, 0]} maxBarSize={14} background={{ fill: 'rgba(255,255,255,0.03)', radius: 4 }}>
          <LabelList dataKey="v" position="right" formatter={(v: unknown) => `${v}%`} style={{ fill: '#efefef', fontSize: 11 }} />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

type TipProps = { active?: boolean; payload?: { name: string; value: number; color: string }[]; label?: string; unit?: string };
function Tip({ active, payload, label, unit = '' }: TipProps) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-white/10 bg-ink-900/95 px-3 py-2 text-xs shadow-xl">
      {label && <div className="mb-1 font-semibold text-zinc-200">{label}</div>}
      {payload.map((p) => (
        <div key={p.name} className="flex items-center gap-2 text-zinc-300">
          <span className="h-2 w-2 rounded-full" style={{ background: p.color }} />
          <span className="flex-1">{p.name}</span>
          <span className="font-mono text-zinc-100">{p.value}{unit}</span>
        </div>
      ))}
    </div>
  );
}

type EndLabelProps = { x?: number; y?: number; index?: number; value?: number; last: number; text: string };
function EndLabel({ x, y, index, value, last, text }: EndLabelProps) {
  if (index !== last || x === undefined || y === undefined) return null;
  return (
    <text x={x + 8} y={y + 4} fill="#efefef" fontSize={11}>
      {text} {value}%
    </text>
  );
}

function CatTick(props: { x?: number; y?: number; payload?: { value: string }; selected: string }) {
  const { x = 0, y = 0, payload, selected } = props;
  const on = payload?.value === selected;
  return (
    <text x={x - 4} y={y + 4} textAnchor="end" fontSize={11} fill={on ? '#F1D67A' : TEXT2} fontWeight={on ? 700 : 400}>
      {payload?.value}
    </text>
  );
}

function Mini({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-white/[0.03] p-2">
      <div className="font-display text-2xl text-zinc-100">{value}</div>
      <div className="text-[10px] text-zinc-500">{label}</div>
    </div>
  );
}

function MetricTable({ sel, base }: { sel: Row; base: Row }) {
  const rows: [string, (m: Metrics) => string][] = [
    ['Tension index', (m) => String(m.tension)],
    ['Fairness index', (m) => String(m.fairness)],
    ...Q_LABELS.map((q, i) => [`Win % ${q}`, (m: Metrics) => pct(m.winByQuartile[i], 1)] as [string, (m: Metrics) => string]),
    ['Day-1 leader wins', (m) => pct(m.day1LeaderWin, 1)],
    ['Points leader after Day 2 wins', (m) => pct(m.day2PointsLeaderWin, 1)],
    ['Champion passed through Ashylum', (m) => pct(m.championVisitedAshylum, 1)],
    ['Demoted at least once', (m) => pct(m.demotedAtLeastOnce, 1)],
    ['Ashylum visitor → final', (m) => pct(m.comebackFinalRate, 1)],
    ['DL-promoted → final', (m) => pct(m.dlPromotedFinal, 1)],
    ['DL-promoted sent straight back', (m) => pct(m.dlSentBack, 1)],
    ['Alliance win lift', (m) => `${m.allianceWinLift.toFixed(2)}×`],
    ['Underdog strategists → final', (m) => pct(m.underdogFinal, 1)],
    ['Low raw + low craft → final', (m) => pct(m.lowBothFinal, 1)],
    ['Top-quartile out by Day 2', (m) => pct(m.topQuartileOutByDay2, 1)],
    ['Lead changes / game', (m) => m.leadChanges.toFixed(2)],
    ['Razor-thin eliminations', (m) => pct(m.razorThinShare, 1)],
    ['Lifeline uses / game', (m) => m.lifelineUsesPerRun.toFixed(2)],
  ];
  return (
    <div className="card overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="text-[10px] uppercase tracking-wider text-zinc-500">
          <tr><th className="p-3 text-left">Metric</th><th className="p-3 text-right">Baseline</th><th className="p-3 text-right text-gold">{sel.label}</th></tr>
        </thead>
        <tbody className="divide-y divide-white/5">
          {rows.map(([k, f]) => (
            <tr key={k}><td className="p-3 text-zinc-300">{k}</td><td className="p-3 text-right font-mono text-zinc-400">{f(base.metrics)}</td><td className="p-3 text-right font-mono">{f(sel.metrics)}</td></tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const get = (id: string) => BASE.find((r) => r.id === id)!.metrics;

function Answers() {
  const b = get('baseline');
  const off = get('dl-off');
  const before = get('dl-before');
  const strong = get('ally-strong');
  const none = get('ally-none');
  const rank = get('pts-rank');
  const flat = get('pts-flat');
  const quarter = get('pts-quarter');
  const front = get('quota-front');
  const back = get('quota-back');
  const flatQ = get('quota-flat');
  const q2244 = get('quota-2244');
  const life = get('lifeline');
  const mixS = get('mix-strategy');
  const mixK = get('mix-skill');
  const third = get('mark-third');
  const QA: { q: string; verdict: string; tone: 'gold' | 'volt' | 'blood'; a: string }[] = [
    {
      q: '1 · Is the Day Leader promotion privilege too powerful?',
      verdict: 'No — keep it, pick AFTER eliminations',
      tone: 'gold',
      a: `Turning it off barely moves who wins (top-quartile win ${pct(off.winByQuartile[0])} off vs ${pct(b.winByQuartile[0])} on). Promotees reach the final ${pct(b.dlPromotedFinal)} of the time but ${pct(b.dlSentBack)} are sent straight back the next day. Its power is social, not mathematical. Letting leaders pick BEFORE eliminations saves ${before.dlSavesPerRun.toFixed(1)} would-be-eliminated players per game and raises the alliance lift to ${before.allianceWinLift.toFixed(2)}× — avoid.`,
    },
    {
      q: '2 · Can an Ashylum player realistically come back and win?',
      verdict: `Yes — ${pct(b.championVisitedAshylum)} of champions passed through it`,
      tone: 'volt',
      a: `${pct(b.demotedAtLeastOnce)} of players are demoted at least once, so the Ashylum is a normal part of the game, not a death sentence. Visitors reach the final ${pct(b.comebackFinalRate)} of the time (base rate 20.8%) and ${pct(b.championWonAshylumFinal)} of champions took the Ashylum Final seat on Day 5.`,
    },
    {
      q: '3 · Do alliances dominate too much?',
      verdict: `No — ${b.allianceWinLift.toFixed(2)}× lift (target ≤ 1.5×)`,
      tone: 'gold',
      a: `Alliance members win ${b.allianceWinLift.toFixed(2)}× as often as solo players (noise band ±0.1). Strong, disciplined alliances reach ${strong.allianceWinLift.toFixed(2)}×, still under the 1.5× ceiling; no-alliance games are ${none.allianceWinLift.toFixed(2)}× by definition. An interactive-heavy game mix pushes it to ${mixS.allianceWinLift.toFixed(2)}×, so keep at least two solo games in each 5-day schedule and cap alliance chats at 5.`,
    },
    {
      q: '4 · Are points too forgiving or too punishing?',
      verdict: 'Slightly sticky — reduce Day 5 weighting to 25%',
      tone: 'volt',
      a: `With full cumulative carry-over (flat) the Day-2 points leader wins ${pct(flat.day2PointsLeaderWin, 1)} and only ${pct(flat.championVisitedAshylum)} of champions came through the Ashylum. Ignoring totals on Day 5 is most open (${pct(rank.championVisitedAshylum)}) but makes Days 1–4 points meaningless. 25% weighting keeps points relevant while raising tension to ${quarter.tension} and fairness to ${quarter.fairness}.`,
    },
    {
      q: '5 · What elimination quota creates the best tension?',
      verdict: 'Back-load it: 2-2-4-4 (or 1-2-4-5)',
      tone: 'gold',
      a: `Tension is similar across quotas; fairness is not. Front-loading (4-4-2-2) eliminates ${pct(front.topQuartileOutByDay2, 1)} of top-quartile players by Day 2 and drops fairness to ${front.fairness}. Back-loading protects talent early (1-2-4-5: ${pct(back.topQuartileOutByDay2, 1)}) but swells the Ashylum to ${back.ashylumSizeByDay[2].toFixed(1)} on Day 3. 2-2-4-4 is the compromise (${pct(q2244.topQuartileOutByDay2, 1)} early talent loss, Ashylum ≤ ${Math.max(...q2244.ashylumSizeByDay).toFixed(1)}). Flat 3-3-3-3 scores ${flatQ.fairness}.`,
    },
    {
      q: '6 · What point system prevents early leaders becoming unbeatable?',
      verdict: `Already solved — Day-1 leader wins ${pct(b.day1LeaderWin)}`,
      tone: 'volt',
      a: `Placement points scaled to pool size, escalating day multipliers (×1.0→×1.5) and a reset Championship keep early leaders catchable: the Day-1 leader wins ${pct(b.day1LeaderWin, 1)} and the cumulative leader after Day 2 wins ${pct(b.day2PointsLeaderWin, 1)}. Cumulative lead changes average ${b.leadChanges.toFixed(1)} per game.`,
    },
    {
      q: '7 · Which mechanics create the most interesting decisions?',
      verdict: 'Day Leader pick, Lifeline, interactive games',
      tone: 'gold',
      a: `Day Leaders split almost evenly between bringing back the weakest (${pct(b.dlPickTypes.weakest ?? 0)}) and the strongest (${pct(b.dlPickTypes.strongest ?? 0)}) — a real dilemma. The Lifeline is used ${life.lifelineUsesPerRun.toFixed(1)}× per game; on its own it costs ${b.fairness - life.fairness} fairness points, so pair it with the other v0.2 changes. Interactive games are where strategists without raw ability get through: underdog strategists reach the final ${pct(mixS.underdogFinal)} in a strategy-heavy mix vs ${pct(mixK.underdogFinal)} in a skill-heavy one. The bottom-third Mark Line cuts "sent straight back" from ${pct(b.markedFailRate)} to ${pct(third.markedFailRate)} while still adding risk.`,
    },
  ];
  return (
    <section className="space-y-3">
      <div>
        <div className="label">Findings</div>
        <h2 className="display text-3xl">Answers to the seven questions</h2>
        <p className="mt-1 text-xs text-zinc-500">Numbers are read live from the simulation results. Skill dominance (top quartile wins ~{pct(b.winByQuartile[0])}) depends mostly on how much luck each game has — calibrate this with real playtest data.</p>
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        {QA.map((x) => (
          <div key={x.q} className="card p-4">
            <div className="text-sm font-semibold text-zinc-100">{x.q}</div>
            <div className={`mt-2 inline-block rounded-full px-2.5 py-1 text-[11px] font-bold ${x.tone === 'gold' ? 'bg-gold/15 text-gold' : x.tone === 'volt' ? 'bg-volt/15 text-volt' : 'bg-blood/15 text-blood'}`}>{x.verdict}</div>
            <p className="mt-2 text-sm leading-relaxed text-zinc-400">{x.a}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
