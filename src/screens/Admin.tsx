import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Avatar, Portal, StatusChip } from '../components/ui';
import { logs, players, pname, startOfDay } from '../data/story';
import { useT } from '../i18n';
import { BASELINE } from '../sim/types';
import { useApp } from '../store';

const PHASES = ['Main window', 'Quiet', 'Main results', 'Ashylum window', 'Quiet', 'Day Leader'];

export default function Admin() {
  const { day, quiet, setQuiet, paused, setPaused, send } = useApp();
  const { t, tx } = useT();
  const [phase, setPhase] = useState(0);
  const [force, setForce] = useState(false);
  const [forced, setForced] = useState<string | null>(null);
  const [demote, setDemote] = useState<number[]>([...BASELINE.demote]);
  const [elim, setElim] = useState<number[]>([...BASELINE.eliminate]);
  const [ann, setAnn] = useState('');
  const [sentAnn, setSentAnn] = useState<string[]>([]);
  const [dq, setDq] = useState<Set<number>>(new Set());
  const [dlEnabled, setDlEnabled] = useState(true);
  const log = logs[day - 1];
  const { status, totals } = startOfDay(day);
  const pool = log.main.map((r) => r.id);
  const alive = Object.values(status).filter((s) => s !== 'eliminated').length;

  // Live submissions feed (simulated)
  const [subs, setSubs] = useState<number[]>([]);
  useEffect(() => setSubs(pool.slice(0, Math.floor(pool.length * 0.55))), [day]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (paused) return;
    const i = setInterval(() => setSubs((s) => (s.length < pool.length ? [...s, pool[s.length]] : s)), 2200);
    return () => clearInterval(i);
  }, [paused, pool]);

  // Quota feasibility
  const flow = useMemo(() => {
    let main = 24;
    let carry = 0;
    let aliveN = 24;
    const rows: { day: number; main: number; ash: number; out: number; carry: number; alive: number; warn?: string }[] = [];
    for (let d = 0; d < 4; d++) {
      const ash = carry + demote[d];
      const promote = Math.min(2, ash);
      const out = Math.min(elim[d], Math.max(0, ash - 1));
      const nextCarry = Math.max(0, ash - promote - out);
      aliveN -= out;
      let warn: string | undefined;
      if (elim[d] > ash - 1) warn = 'Quota larger than Ashylum';
      else if (ash - 1 - out < 1) warn = 'No Day Leader candidate';
      rows.push({ day: d + 1, main, ash, out, carry: nextCarry, alive: aliveN, warn });
      main = main - demote[d] + promote;
      carry = nextCarry;
    }
    return { rows, day5Main: main, day5Alive: aliveN };
  }, [demote, elim]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="label">{t('admin')}</div>
          <h1 className="display text-4xl">Season 01 · {t('day')} {day}</h1>
        </div>
        <div className="flex gap-2">
          <Kpi label={tx('Alive', 'जीवित')} value={alive} />
          <Kpi label={t('submissions')} value={`${subs.length}/${pool.length}`} />
          <Kpi label={tx('Phase', 'चरण')} value={PHASES[phase]} small />
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {/* Match control */}
        <Panel title={t('matches')} className="lg:col-span-2">
          <div className="flex gap-1">
            {PHASES.map((p, i) => (
              <button key={i} onClick={() => setPhase(i)} className={`flex-1 rounded-lg border px-1 py-2 text-[10px] font-semibold uppercase tracking-wider ${i === phase ? 'border-gold bg-gold/15 text-gold' : i < phase ? 'border-white/10 bg-white/5 text-zinc-400' : 'border-white/5 text-zinc-600'}`}>
                {p}
              </button>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <button className="btn-volt" onClick={() => { setPhase(0); setPaused(false); }}>▶ {tx('Start Main', 'मुख्य शुरू')}</button>
            <button className="btn-ghost" onClick={() => setPaused(!paused)}>{paused ? '▶ Resume' : '❚❚ Pause'}</button>
            <button className="btn-ghost" onClick={() => setPhase((p) => Math.min(PHASES.length - 1, p + 1))}>⏭ {tx('End phase', 'चरण समाप्त')}</button>
            <button className="btn-blood" onClick={() => setForce(true)}>⚡ {tx('Force results', 'नतीजे लागू करें')}</button>
            <label className="btn-ghost cursor-pointer">
              <input type="checkbox" checked={quiet} onChange={(e) => setQuiet(e.target.checked)} className="accent-volt" /> {t('quietPeriod')}
            </label>
          </div>
          {paused && <div className="mt-3 rounded-lg bg-blood/10 px-3 py-2 text-xs text-blood">⏸ {tx('Matches paused. Player timers frozen; deadline will extend by the paused duration.', 'मुकाबले रुके हैं।')}</div>}
          {forced && <div className="mt-3 rounded-lg bg-gold/10 px-3 py-2 text-xs text-gold">⚡ {forced}</div>}

          <div className="mt-5">
            <div className="label mb-2">{t('submissions')}</div>
            <div className="mb-2 h-1.5 overflow-hidden rounded-full bg-white/5">
              <motion.div className="h-full bg-volt" animate={{ width: `${(subs.length / pool.length) * 100}%` }} />
            </div>
            <div className="max-h-48 space-y-1 overflow-y-auto">
              <AnimatePresence initial={false}>
                {[...subs].reverse().slice(0, 8).map((id, i) => (
                  <motion.div key={id} initial={{ opacity: 0, x: -10, backgroundColor: 'rgba(46,155,255,.2)' }} animate={{ opacity: 1, x: 0, backgroundColor: 'rgba(0,0,0,0)' }} className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm">
                    <Avatar id={id} size={22} />
                    <span className="flex-1">{pname(id)}</span>
                    <span className="font-mono text-[11px] text-zinc-500">{i === 0 ? 'just now' : `${i * 2 + 1}m ago`}</span>
                    <span className="text-[10px] uppercase tracking-wider text-emerald-400">sealed</span>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </div>
        </Panel>

        {/* Day Leader */}
        <Panel title={t('dayLeader')}>
          {day === 5 ? (
            <div className="text-sm text-zinc-500">{tx('Disabled on the final day.', 'अंतिम दिन बंद।')}</div>
          ) : (
            <div className="space-y-3 text-sm">
              <div className="flex items-center gap-3">
                <Avatar id={log.privilegeHolder ?? log.dayLeader} size={40} ring="gold" />
                <div>
                  <div className="font-semibold">{pname(log.privilegeHolder ?? log.dayLeader)}</div>
                  <div className="text-xs text-zinc-500">{tx('Main #1 · privilege holder', 'मुख्य #1')}</div>
                </div>
              </div>
              <div className="rounded-lg bg-white/5 p-3 text-xs text-zinc-400">
                {log.candidates.filter((c) => c.eligible).length} {tx('eligible candidates', 'योग्य उम्मीदवार')} · {tx('auto-pick in', 'स्वतः चयन')} <b className="font-mono text-gold">29:41</b>
              </div>
              <label className="label block">{tx('Host override', 'होस्ट ओवरराइड')}</label>
              <select className="w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-sm">
                <option>— {tx('Let the Day Leader choose', 'नेता को चुनने दें')} —</option>
                {log.candidates.filter((c) => c.eligible).map((c) => (
                  <option key={c.id}>{pname(c.id)}</option>
                ))}
              </select>
              <label className="flex items-center justify-between text-xs">
                {tx('Privilege enabled today', 'आज विशेषाधिकार चालू')}
                <input type="checkbox" checked={dlEnabled} onChange={(e) => setDlEnabled(e.target.checked)} className="accent-gold" />
              </label>
            </div>
          )}
        </Panel>

        {/* Quotas */}
        <Panel title={t('quotas')} className="lg:col-span-2">
          <div className="mb-3 flex flex-wrap gap-2 text-xs">
            <button className="chip border-white/15 text-zinc-300" onClick={() => { setDemote([6, 5, 5, 5]); setElim([2, 3, 4, 3]); }}>Approved · 2-3-4-3</button>
            <button className="chip border-gold/40 text-gold" onClick={() => { setDemote([6, 5, 5, 5]); setElim([2, 2, 4, 4]); }}>Sim-recommended · 2-2-4-4</button>
            <button className="chip border-white/15 text-zinc-300" onClick={() => { setDemote([6, 5, 5, 5]); setElim([1, 2, 4, 5]); }}>Back-loaded · 1-2-4-5</button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-sm">
              <thead className="text-[10px] uppercase tracking-wider text-zinc-500">
                <tr>
                  <th className="p-2 text-left">Day</th><th className="p-2">Main pool</th><th className="p-2">Demote</th><th className="p-2">Ashylum</th><th className="p-2">Eliminate</th><th className="p-2">Carry-over</th><th className="p-2">Alive</th><th />
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-center font-mono">
                {flow.rows.map((r, i) => (
                  <tr key={r.day}>
                    <td className="p-2 text-left font-display text-lg">{r.day}</td>
                    <td className="p-2">{r.main}</td>
                    <td className="p-2"><Stepper value={demote[i]} onChange={(v) => setDemote((d) => d.map((x, j) => (j === i ? v : x)))} /></td>
                    <td className="p-2 text-blood">{r.ash}</td>
                    <td className="p-2"><Stepper value={elim[i]} onChange={(v) => setElim((d) => d.map((x, j) => (j === i ? v : x)))} /></td>
                    <td className="p-2">{r.carry}</td>
                    <td className="p-2">{r.alive}</td>
                    <td className="p-2 text-left text-[11px] text-blood">{r.warn}</td>
                  </tr>
                ))}
                <tr>
                  <td className="p-2 text-left font-display text-lg text-gold">5</td>
                  <td className="p-2">{flow.day5Main}</td>
                  <td className="p-2 text-left font-sans text-xs text-zinc-400" colSpan={6}>
                    Top {BASELINE.finalMainSeats} → Championship · Ashylum Final ({flow.day5Main - BASELINE.finalMainSeats + flow.rows[3].carry}) → 1 seat · {flow.day5Alive} {tx('alive entering Day 5', 'दिन 5 में जीवित')}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </Panel>

        {/* Announcements */}
        <Panel title={t('announcements')}>
          <textarea value={ann} onChange={(e) => setAnn(e.target.value)} rows={3} placeholder={tx('Message every player…', 'सभी खिलाड़ियों को संदेश…')} className="w-full rounded-lg border border-white/10 bg-black/40 p-3 text-sm outline-none focus:border-gold" />
          <div className="mt-2 flex gap-2">
            <button
              className="btn-gold flex-1"
              disabled={!ann.trim()}
              onClick={() => {
                send('lobby', { from: 'host', text: ann.trim(), mine: false });
                setSentAnn((s) => [ann.trim(), ...s]);
                setAnn('');
              }}
            >
              {t('send')}
            </button>
            <button className="btn-ghost text-xs" onClick={() => setAnn('The Ashylum opens in 30 minutes. Demoted players: be ready.')}>Template</button>
          </div>
          <div className="mt-3 space-y-1">
            {sentAnn.map((a, i) => (
              <div key={i} className="rounded-lg bg-gold/5 px-3 py-2 text-xs text-zinc-300">📣 {a}</div>
            ))}
          </div>
        </Panel>

        {/* Players */}
        <Panel title={`${t('players')} · ${players.length}`} className="lg:col-span-3">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead className="text-[10px] uppercase tracking-wider text-zinc-500">
                <tr><th className="p-2 text-left">Player</th><th className="p-2 text-left">Status</th><th className="p-2 text-right">Points</th><th className="p-2">Alliance</th><th className="p-2">Today</th><th className="p-2 text-right">Actions</th></tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {players.map((p) => {
                  const submitted = subs.includes(p.id);
                  const isDq = dq.has(p.id);
                  return (
                    <tr key={p.id} className={isDq ? 'opacity-40' : ''}>
                      <td className="p-2"><div className="flex items-center gap-2"><Avatar id={p.id} size={24} dim={status[p.id] === 'eliminated'} />{pname(p.id)}</div></td>
                      <td className="p-2"><StatusChip status={isDq ? 'eliminated' : status[p.id]} /></td>
                      <td className="p-2 text-right font-mono">{totals[p.id].toFixed(1)}</td>
                      <td className="p-2 text-center text-xs text-zinc-400">{p.allianceId !== null ? ['Tea Room', 'North Stars', 'Red Line', 'Quiet Ones'][p.allianceId] : '—'}</td>
                      <td className="p-2 text-center text-xs">{status[p.id] === 'main' ? (submitted ? <span className="text-emerald-400">sealed</span> : <span className="text-zinc-500">pending</span>) : status[p.id] === 'ashylum' ? <span className="text-blood">ashylum</span> : '—'}</td>
                      <td className="p-2 text-right">
                        <button className="mr-1 rounded border border-white/10 px-2 py-0.5 text-[11px] text-zinc-400 hover:text-zinc-100">Warn</button>
                        <button className="rounded border border-blood/30 px-2 py-0.5 text-[11px] text-blood" onClick={() => setDq((s) => { const n = new Set(s); if (n.has(p.id)) n.delete(p.id); else n.add(p.id); return n; })}>{isDq ? 'Restore' : 'DQ'}</button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Panel>
      </div>

      <Portal>
      <AnimatePresence>
        {force && (
          <motion.div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} className="w-full max-w-sm rounded-2xl border border-blood/40 bg-ink-700 p-6">
              <div className="display text-3xl text-blood">{tx('Force results?', 'नतीजे लागू करें?')}</div>
              <p className="mt-2 text-sm text-zinc-400">{tx(`${pool.length - subs.length} players have not submitted. They will be ranked last and receive the −20 no-show penalty. This is logged and cannot be undone.`, 'जिन्होंने जमा नहीं किया वे आख़िरी रहेंगे।')}</p>
              <div className="mt-5 flex gap-2">
                <button className="btn-ghost flex-1" onClick={() => setForce(false)}>{tx('Cancel', 'रद्द')}</button>
                <button className="btn-blood flex-1" onClick={() => { setForce(false); setPhase(2); setForced(`Results forced at ${new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })} · ${pool.length - subs.length} no-shows`); }}>
                  {tx('Force', 'लागू करें')}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      </Portal>
    </div>
  );
}

function Panel({ title, children, className = '' }: { title: string; children: ReactNode; className?: string }) {
  return (
    <section className={`card p-4 ${className}`}>
      <div className="label mb-3">{title}</div>
      {children}
    </section>
  );
}
function Kpi({ label, value, small }: { label: string; value: ReactNode; small?: boolean }) {
  return (
    <div className="card px-3 py-2 text-right">
      <div className="label">{label}</div>
      <div className={`font-display ${small ? 'text-lg' : 'text-2xl'} text-zinc-100`}>{value}</div>
    </div>
  );
}
function Stepper({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  return (
    <div className="inline-flex items-center overflow-hidden rounded-lg border border-white/10">
      <button className="px-2 py-0.5 text-zinc-400 hover:bg-white/5" onClick={() => onChange(Math.max(0, value - 1))}>−</button>
      <span className="w-6 text-center">{value}</span>
      <button className="px-2 py-0.5 text-zinc-400 hover:bg-white/5" onClick={() => onChange(Math.min(9, value + 1))}>+</button>
    </div>
  );
}
