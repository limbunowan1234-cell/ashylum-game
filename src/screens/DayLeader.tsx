import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Avatar, HoldButton, Portal, Sparkline } from '../components/ui';
import { cast, form, logs, pname, YOU } from '../data/story';
import { useT } from '../i18n';
import { useApp } from '../store';

type Stage = 'intro' | 'select' | 'reveal' | 'done';

export default function DayLeader() {
  const { day, go, setLeaderPick, clearLeaderPick, leaderPicks } = useApp();
  const { t, tx } = useT();
  const log = logs[day - 1];
  const holder = log.privilegeHolder ?? log.dayLeader;
  const [stage, setStage] = useState<Stage>(leaderPicks[day] !== undefined ? 'done' : 'intro');
  const [sel, setSel] = useState<number | null>(null);
  const [confirm, setConfirm] = useState(false);
  useEffect(() => {
    setStage(leaderPicks[day] !== undefined ? 'done' : 'intro');
    setSel(null);
    setConfirm(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [day]);

  if (day === 5)
    return (
      <div className="card mt-8 p-6 text-center">
        <div className="text-4xl text-zinc-600">♛</div>
        <div className="display mt-2 text-3xl text-zinc-400">{tx('Privilege disabled', 'विशेषाधिकार बंद')}</div>
        <p className="mt-2 text-sm text-zinc-500">{tx('There is no Day Leader promotion on the final day. Seats are earned in the Main Match and the Ashylum Final.', 'अंतिम दिन कोई वापसी नहीं।')}</p>
      </div>
    );

  const candidates = log.candidates;
  const eligible = candidates.filter((c) => c.eligible);
  const pickedId = leaderPicks[day] ?? sel;

  return (
    <div className="space-y-5">
      <Portal>
        <AnimatePresence>{stage === 'intro' && <Intro day={day} holder={holder} onDone={() => setStage('select')} />}</AnimatePresence>
        <AnimatePresence>{stage === 'reveal' && sel !== null && <Reveal id={sel} onDone={() => { setLeaderPick(day, sel); setStage('done'); }} />}</AnimatePresence>
      </Portal>

      <div className="relative overflow-hidden rounded-2xl border border-gold/30 bg-gradient-to-br from-gold/10 via-ink-700 to-ink-800 p-5">
        <div className="absolute -right-4 -top-6 text-[7rem] leading-none text-gold/10">♛</div>
        <div className="label text-gold/80">{t('day')} {day} · {t('dayLeader')}</div>
        <div className="mt-3 flex items-center gap-3">
          <Avatar id={holder} size={52} ring="gold" />
          <div>
            <div className="display text-3xl gold-foil">{pname(holder)}</div>
            <div className="text-xs text-zinc-400">{holder === YOU ? tx('Your privilege. Your responsibility.', 'आपका विशेषाधिकार। आपकी ज़िम्मेदारी।') : tx(`Prototype: you are acting as ${pname(holder)}`, `प्रोटोटाइप: आप ${pname(holder)} की भूमिका में`)}</div>
          </div>
        </div>
        <p className="mt-4 text-sm text-zinc-300">{tx('You must bring exactly one player back from the Ashylum. They return marked.', 'आपको ठीक एक खिलाड़ी को ऐशाइलम से वापस लाना है। वह चिह्नित लौटेगा।')}</p>
        <div className="mt-3 flex items-center gap-2 text-xs text-zinc-500">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-gold" /> {tx('Auto-pick in 30:00 if you do not choose', '30:00 में अपने आप चुना जाएगा')}
        </div>
      </div>

      {stage === 'done' && pickedId !== null ? (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="card p-5 text-center">
          <div className="label">{t('returned')}</div>
          <div className="mt-3 flex justify-center"><Avatar id={pickedId} size={72} ring="gold" /></div>
          <div className="display mt-2 text-3xl">{pname(pickedId)}</div>
          <div className="mt-1 text-xs text-gold">◆ {t('marked')} · {tx('Mark Line: bottom half tomorrow', 'चिह्न रेखा: कल निचला आधा')}</div>
          {log.dlPick !== null && log.dlPick !== pickedId && (
            <div className="mt-3 text-[11px] text-zinc-500">{tx(`In the scripted storyline, ${pname(holder)} chose ${pname(log.dlPick)}.`, `कहानी में ${pname(log.dlPick)} चुने गए।`)}</div>
          )}
          <div className="mt-5 flex gap-2">
            <button className="btn-ghost flex-1" onClick={() => { clearLeaderPick(day); setStage('intro'); setSel(null); }}>{tx('Replay ceremony', 'समारोह फिर से')}</button>
            <button className="btn-gold flex-1" onClick={() => go('results')}>{t('results')}</button>
          </div>
        </motion.div>
      ) : (
        <>
          <div className="flex items-end justify-between">
            <div>
              <div className="label">{tx('Ashylum standings', 'ऐशाइलम स्थिति')}</div>
              <div className="display text-2xl">{tx('Choose who returns', 'चुनें कौन लौटे')}</div>
            </div>
            <div className="text-xs text-zinc-500">{eligible.length} {tx('eligible', 'योग्य')}</div>
          </div>
          {eligible.length === 0 && <div className="card p-4 text-sm text-zinc-400">{tx('No eligible player tonight. The privilege converts to +15 points.', 'आज कोई योग्य नहीं। +15 अंक।')}</div>}
          <div className="space-y-2">
            {candidates.map((c, i) => (
              <CandidateCard key={c.id} id={c.id} rank={i + 1} day={day} reason={c.reason} selected={sel === c.id} onSelect={() => c.eligible && setSel(c.id)} />
            ))}
          </div>
          <div className="sticky bottom-[4.5rem] z-10 -mx-4 bg-gradient-to-t from-ink via-ink/95 to-transparent px-4 pb-3 pt-6">
            <button className="btn-gold w-full py-4 uppercase tracking-[0.2em] disabled:!opacity-100 disabled:bg-ink-500 disabled:text-zinc-500 disabled:shadow-none" disabled={sel === null} onClick={() => setConfirm(true)}>
              {t('promote')} {sel !== null ? pname(sel) : ''}
            </button>
          </div>
        </>
      )}

      {/* Consequence preview */}
      <Portal>
      <AnimatePresence>
        {confirm && sel !== null && (
          <motion.div className="fixed inset-0 z-50 flex items-end bg-black/80 backdrop-blur-md sm:items-center sm:justify-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setConfirm(false)}>
            <motion.div initial={{ y: 80 }} animate={{ y: 0 }} exit={{ y: 80 }} transition={{ type: 'spring', damping: 26 }} onClick={(e) => e.stopPropagation()} className="w-full max-w-md rounded-t-3xl border border-gold/30 bg-ink-700 p-6 sm:rounded-3xl">
              <div className="label text-gold/80">{tx('Consequences', 'परिणाम')}</div>
              <div className="mt-3 flex items-center gap-3">
                <Avatar id={sel} size={48} ring="gold" />
                <div className="display text-3xl">{pname(sel)}</div>
              </div>
              <ul className="mt-4 space-y-2.5 text-sm text-zinc-300">
                <li className="flex gap-2"><span className="text-volt">→</span>{tx('Returns to the Main Match tomorrow.', 'कल मुख्य मुकाबले में लौटेगा।')}</li>
                <li className="flex gap-2"><span className="text-gold">◆</span>{tx('Marked for one day: finishing in the bottom half sends them straight back.', 'एक दिन चिह्नित: निचले आधे में रहे तो सीधे वापस।')}</li>
                <li className="flex gap-2"><span className="text-zinc-500">✕</span>{tx('Cannot be promoted by tomorrow’s Day Leader.', 'कल का नेता इन्हें वापस नहीं ला सकेगा।')}</li>
                <li className="flex gap-2"><span className="text-blood">!</span>{tx('Your choice is announced to all players. It cannot be undone.', 'आपका फ़ैसला सबको बताया जाएगा। बदला नहीं जा सकता।')}</li>
              </ul>
              <div className="mt-5">
                <HoldButton label={t('holdToConfirm')} duration={2000} onComplete={() => { setConfirm(false); setStage('reveal'); }} />
              </div>
              <button className="mt-2 w-full py-2 text-xs text-zinc-500" onClick={() => setConfirm(false)}>{tx('Cancel', 'रद्द करें')}</button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      </Portal>
    </div>
  );
}

function CandidateCard({ id, rank, day, reason, selected, onSelect }: { id: number; rank: number; day: number; reason?: string; selected: boolean; onSelect: () => void }) {
  const { tx } = useT();
  const f = form(id, day);
  const daysIn = logs.slice(0, day).filter((l) => l.ashylum.some((a) => a.id === id)).length;
  const total = logs[day - 1].totals[id];
  const reasonText: Record<string, string> = {
    winner: tx('Ashylum winner · already returning', 'विजेता · पहले से वापसी'),
    eliminated: tx('Eliminated tonight', 'आज रात बाहर'),
    repeat: tx('Promoted yesterday · not eligible', 'कल लौटे थे · अयोग्य'),
  };
  const disabled = !!reason;
  return (
    <motion.button
      layout
      onClick={onSelect}
      disabled={disabled}
      whileTap={disabled ? undefined : { scale: 0.98 }}
      className={`relative flex w-full items-center gap-3 overflow-hidden rounded-2xl border p-3 text-left transition ${
        selected ? 'border-gold bg-gold/10 shadow-gold' : disabled ? 'border-white/5 bg-black/30 opacity-50' : 'border-blood-dark/40 bg-gradient-to-r from-blood-deep/40 to-black/40 hover:border-blood/60'
      }`}
    >
      <div className={`display w-5 text-xl ${reason === 'eliminated' ? 'text-blood' : reason === 'winner' ? 'text-volt' : 'text-zinc-500'}`}>{rank}</div>
      <Avatar id={id} size={44} dim={reason === 'eliminated'} ring={selected ? 'gold' : undefined} />
      <div className="min-w-0 flex-1">
        <div className={`truncate font-semibold ${reason === 'eliminated' ? 'line-through' : ''}`}>{pname(id)}</div>
        <div className="truncate text-[11px] text-zinc-500">{cast(id).bio} · {cast(id).city}</div>
        <div className="mt-1 text-[11px] text-zinc-400">
          {reason ? <span className={reason === 'winner' ? 'text-volt' : reason === 'eliminated' ? 'text-blood' : 'text-zinc-500'}>{reasonText[reason]}</span> : <>{daysIn} {tx('night(s) in the Ashylum', 'रात ऐशाइलम में')} · {total.toFixed(0)} pts</>}
        </div>
      </div>
      <div className="flex flex-col items-end gap-1">
        <Sparkline values={f.map((x) => x.score)} color={selected ? '#D4AF37' : '#E5383B'} />
        <div className="font-mono text-[10px] text-zinc-600">{f.map((x) => (x.where === 'ashylum' ? `A${x.rank}` : `${x.rank}`)).join(' · ')}</div>
      </div>
      {selected && <motion.div layoutId="sel" className="absolute inset-y-2 left-0 w-1 rounded-full bg-gold" />}
    </motion.button>
  );
}

/** Cinematic intro: letterbox bars, spotlight sweep, gold-foil title. */
function Intro({ day, holder, onDone }: { day: number; holder: number; onDone: () => void }) {
  const { tx } = useT();
  const done = useRef(onDone);
  done.current = onDone;
  useEffect(() => {
    const tm = setTimeout(() => done.current(), 4200);
    return () => clearTimeout(tm);
  }, []);
  return (
    <motion.div className="fixed inset-0 z-[70] flex items-center justify-center overflow-hidden bg-black" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.6 } }} onClick={onDone}>
      <motion.div className="absolute inset-x-0 top-0 bg-black" initial={{ height: 0 }} animate={{ height: '14vh' }} transition={{ duration: 0.8, ease: 'easeOut' }} style={{ zIndex: 2, boxShadow: '0 1px 0 rgba(212,175,55,.3)' }} />
      <motion.div className="absolute inset-x-0 bottom-0 bg-black" initial={{ height: 0 }} animate={{ height: '14vh' }} transition={{ duration: 0.8, ease: 'easeOut' }} style={{ zIndex: 2, boxShadow: '0 -1px 0 rgba(212,175,55,.3)' }} />
      <motion.div
        className="absolute h-[140vh] w-[60vh] rounded-full"
        style={{ background: 'radial-gradient(ellipse at center, rgba(241,214,122,.35), rgba(212,175,55,.08) 40%, transparent 70%)', filter: 'blur(10px)' }}
        initial={{ x: '-80vw', rotate: -20, opacity: 0 }}
        animate={{ x: ['-80vw', '30vw', '0vw'], rotate: [-20, 10, 0], opacity: [0, 1, 1] }}
        transition={{ duration: 2.2, ease: 'easeInOut' }}
      />
      <div className="relative z-[3] text-center">
        <motion.div initial={{ opacity: 0, letterSpacing: '1em' }} animate={{ opacity: 1, letterSpacing: '0.5em' }} transition={{ delay: 0.4, duration: 1.2 }} className="text-xs uppercase text-gold/70">
          {tx('Day', 'दिन')} {day}
        </motion.div>
        <motion.div initial={{ opacity: 0, scale: 0.4, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ delay: 1.2, type: 'spring', damping: 12 }} className="my-3 text-6xl text-gold drop-shadow-[0_0_25px_rgba(212,175,55,.8)]">
          ♛
        </motion.div>
        <motion.h1 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.6, duration: 0.8 }} className="display text-7xl gold-foil sm:text-8xl">
          DAY LEADER
        </motion.h1>
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 2.4 }} className="mt-5 flex items-center justify-center gap-3">
          <Avatar id={holder} size={44} ring="gold" />
          <span className="display text-3xl text-zinc-100">{pname(holder)}</span>
        </motion.div>
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: [0, 1, 0.4, 1] }} transition={{ delay: 3, duration: 1 }} className="mt-6 text-[10px] uppercase tracking-[0.4em] text-zinc-500">
          {tx('Tap to continue', 'जारी रखने के लिए टैप करें')}
        </motion.div>
      </div>
    </motion.div>
  );
}

/** The promotion reveal: crimson card in chains → chains shatter → card flips to gold → "RETURNED · MARKED" stamp. */
function Reveal({ id, onDone }: { id: number; onDone: () => void }) {
  const { tx } = useT();
  const [phase, setPhase] = useState(0);
  useEffect(() => {
    const ts = [setTimeout(() => setPhase(1), 1300), setTimeout(() => setPhase(2), 2000), setTimeout(() => setPhase(3), 3000)];
    return () => ts.forEach(clearTimeout);
  }, []);
  const shards = useMemo(() => Array.from({ length: 28 }, (_, i) => ({ a: (i / 28) * Math.PI * 2 + Math.random() * 0.3, d: 140 + Math.random() * 160, s: 4 + Math.random() * 6, gold: i % 3 === 0 })), []);
  return (
    <motion.div className="fixed inset-0 z-[70] flex flex-col items-center justify-center overflow-hidden bg-black" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <motion.div className="absolute inset-0" animate={{ background: phase >= 2 ? 'radial-gradient(circle at 50% 45%, rgba(212,175,55,.35), transparent 60%)' : 'radial-gradient(circle at 50% 45%, rgba(139,0,0,.45), transparent 60%)' }} transition={{ duration: 0.8 }} />
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="relative mb-8 text-[10px] uppercase tracking-[0.5em] text-zinc-400">
        {phase < 2 ? tx('The Day Leader has chosen', 'नेता ने चुन लिया है') : tx('Returning to the game', 'खेल में वापसी')}
      </motion.div>
      <div className="relative" style={{ perspective: 900 }}>
        <motion.div
          animate={phase === 0 ? { x: [0, -3, 3, -2, 2, 0] } : phase >= 2 ? { rotateY: 360, scale: [1, 1.12, 1] } : {}}
          transition={phase === 0 ? { repeat: Infinity, duration: 0.5 } : { duration: 0.9, ease: 'easeInOut' }}
          className={`relative flex h-72 w-52 flex-col items-center justify-center gap-3 rounded-2xl border-2 ${phase >= 2 ? 'border-gold bg-gradient-to-b from-gold/30 to-ink-800 shadow-[0_0_60px_rgba(212,175,55,.6)]' : 'border-blood bg-gradient-to-b from-blood-deep to-black shadow-blood'}`}
          style={{ transformStyle: 'preserve-3d' }}
        >
          <Avatar id={id} size={88} ring={phase >= 2 ? 'gold' : 'blood'} />
          <div className={`display text-3xl ${phase >= 2 ? 'gold-foil' : 'text-zinc-200'}`}>{pname(id)}</div>
          <div className="text-[10px] uppercase tracking-[0.3em] text-zinc-500">{cast(id).city}</div>
        </motion.div>
        {/* Chains */}
        <AnimatePresence>
          {phase < 1 && (
            <motion.svg className="pointer-events-none absolute -inset-6 h-[calc(100%+3rem)] w-[calc(100%+3rem)]" viewBox="0 0 100 100" preserveAspectRatio="none" exit={{ opacity: 0, scale: 1.3 }} transition={{ duration: 0.3 }}>
              {[[0, 20, 100, 80], [0, 80, 100, 20], [0, 50, 100, 50]].map(([x1, y1, x2, y2], i) => (
                <motion.line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#5a5a66" strokeWidth="2.4" strokeDasharray="4 2" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: i * 0.2, duration: 0.5 }} />
              ))}
            </motion.svg>
          )}
        </AnimatePresence>
        {/* Shards */}
        {phase >= 1 &&
          shards.map((s, i) => (
            <motion.span
              key={i}
              className={`absolute left-1/2 top-1/2 rounded-sm ${s.gold ? 'bg-gold' : 'bg-zinc-500'}`}
              style={{ width: s.s, height: s.s / 2 }}
              initial={{ x: 0, y: 0, opacity: 1, rotate: 0 }}
              animate={{ x: Math.cos(s.a) * s.d, y: Math.sin(s.a) * s.d, opacity: 0, rotate: 360 }}
              transition={{ duration: 1.1, ease: 'easeOut' }}
            />
          ))}
        {/* Stamp */}
        {phase >= 3 && (
          <div className="pointer-events-none absolute inset-x-0 -bottom-8 flex justify-center">
            <motion.div initial={{ scale: 3, opacity: 0, rotate: -20 }} animate={{ scale: 1, opacity: 1, rotate: -8 }} transition={{ type: 'spring', damping: 11 }} className="rounded-md border-[3px] border-gold bg-black/85 px-4 py-1 text-center font-display leading-none text-gold shadow-gold">
              <div className="text-3xl tracking-[0.2em]">RETURNED</div>
              <div className="mt-0.5 text-base tracking-[0.35em]">◆ MARKED</div>
            </motion.div>
          </div>
        )}
      </div>
      {phase >= 3 && (
        <motion.button initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }} className="btn-gold relative mt-16 px-8 uppercase tracking-[0.2em]" onClick={onDone}>
          {tx('Continue', 'जारी रखें')}
        </motion.button>
      )}
    </motion.div>
  );
}
