import { AnimatePresence, motion } from 'framer-motion';
import { useMemo, useState } from 'react';
import { Avatar, Countdown } from '../components/ui';
import LastLight from '../games/LastLight';
import { gameById, logs, pname, YOU } from '../data/story';
import { useT } from '../i18n';
import { createRng } from '../sim/rng';
import { BASELINE } from '../sim/types';
import { useApp } from '../store';

export default function AshylumMatch() {
  const { day, deadline, go } = useApp();
  const { t, tx, lang } = useT();
  const log = logs[day - 1];
  const pool = log.ashylum.map((r) => r.id);
  const mine = pool.includes(YOU);
  const [preview, setPreview] = useState(false);
  const asPlayer = mine || preview;
  const [stage, setStage] = useState<'brief' | 'play' | 'done'>('brief');
  const [score, setScore] = useState(0);
  const finalDay = day === 5;
  const E = finalDay ? pool.length - 1 : BASELINE.eliminate[day - 1];
  const g = gameById(finalDay ? 'last-light' : log.ashylumGame);
  const mainRow = log.main.find((r) => r.id === YOU);
  const dl = log.privilegeHolder ?? log.dayLeader;

  const ranked = useMemo(() => {
    const rng = createRng(day * 977);
    const others = pool.filter((id) => id !== YOU).map((id) => ({ id, score: Math.max(2, Math.round(rng.normal(7, 2.2))) }));
    return [...others, { id: YOU, score }].sort((a, b) => b.score - a.score || (a.id === YOU ? -1 : 1));
  }, [pool, score, day]);
  const myRank = ranked.findIndex((r) => r.id === YOU) + 1;
  // Risk before playing: share of non-winners who are eliminated. After: depends on rank.
  const baseRisk = Math.min(1, E / Math.max(1, pool.length - 1));
  const risk = stage === 'done' ? (myRank === 1 ? 0 : myRank > pool.length - E ? 1 : Math.max(0.1, (myRank - 1) / pool.length)) : baseRisk;

  return (
    <div className="space-y-5 pb-4 text-zinc-300">
      {/* Banner */}
      <motion.section initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1.2 }} className="relative overflow-hidden py-6 text-center">
        <motion.div initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 0.9, ease: 'easeOut' }} className="hairline-red mx-auto mb-5 w-2/3" />
        <div className="label text-blood/70">{finalDay ? tx('Final day', 'अंतिम दिन') : `${t('day')} ${day}`} · {t('ashylumMatch')}</div>
        <h1 className="display mt-2 text-6xl tracking-[0.08em] blood-text animate-flicker sm:text-7xl">{finalDay ? 'ASHYLUM FINAL' : 'THE ASHYLUM'}</h1>
        {asPlayer ? (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }} className="mt-3 inline-flex items-center gap-2 rounded-full border border-blood/50 bg-blood/10 px-4 py-1.5 text-xs font-bold uppercase tracking-[0.3em] text-blood">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-blood" /> {t('demoted')}
            {mainRow && <span className="text-blood/60">· Main #{mainRow.rank}/{log.main.length}</span>}
          </motion.div>
        ) : (
          <div className="mt-3 text-xs uppercase tracking-[0.3em] text-zinc-500">{tx('You are watching', 'आप देख रहे हैं')}</div>
        )}
        <motion.div initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 0.9, delay: 0.2 }} className="hairline-red mx-auto mt-5 w-2/3" />
      </motion.section>

      {/* Risk + timer */}
      <section className="grid grid-cols-2 gap-3">
        <div className="card-ash p-4">
          <div className="label text-blood/60">{t('eliminationRisk')}</div>
          <div className="mt-3 flex items-center gap-3">
            <div className="relative h-14 w-14">
              <svg viewBox="0 0 36 36" className="h-14 w-14 -rotate-90">
                <circle cx="18" cy="18" r="15.5" fill="none" stroke="#3A0406" strokeWidth="3.5" />
                <motion.circle cx="18" cy="18" r="15.5" fill="none" stroke="#E5383B" strokeWidth="3.5" strokeLinecap="round" strokeDasharray="97.4" initial={{ strokeDashoffset: 97.4 }} animate={{ strokeDashoffset: 97.4 * (1 - risk) }} transition={{ duration: 1.2 }} />
              </svg>
              <div className="absolute inset-0 flex animate-heartbeat items-center justify-center font-display text-lg text-blood">{Math.round(risk * 100)}%</div>
            </div>
            <div className="text-xs leading-snug text-zinc-500">
              {E} {tx('of', 'में से')} {pool.length} {tx('eliminated tonight', 'आज रात बाहर')}
            </div>
          </div>
        </div>
        <div className="card-ash p-4">
          <div className="label text-blood/60">{t('closesIn')}</div>
          <div className="mt-3"><Countdown target={deadline} size="sm" tone="blood" /></div>
          <div className="mt-1 text-xs text-zinc-600">{tx('Window 18:00–22:00', 'समय 18:00–22:00')}</div>
        </div>
      </section>

      {/* Rules & ways back */}
      <section className="card-ash p-4">
        <div className="label mb-2 text-blood/60">{lang === 'hi' ? g.nameHi : g.name}</div>
        <p className="text-sm text-zinc-300">{g.blurb}</p>
        <div className="hairline-red my-4" />
        <div className="label mb-2 text-blood/60">{t('comebackPaths')}</div>
        <ol className="space-y-2 text-sm">
          <li className="flex gap-3"><span className="font-display text-xl text-gold">I</span><span><b className="text-zinc-100">{tx('Win the match', 'मुकाबला जीतें')}</b> — {finalDay ? tx('take the 5th Championship seat.', 'पाँचवीं चैंपियनशिप सीट लें।') : tx('return to the main game tomorrow, unmarked.', 'कल मुख्य खेल में बिना चिह्न लौटें।')}</span></li>
          {!finalDay && <li className="flex gap-3"><span className="font-display text-xl text-gold">II</span><span><b className="text-zinc-100">{tx('Survive and be chosen', 'बचें और चुने जाएँ')}</b> — {tx('Day Leader', 'दिन का नेता')} <b className="text-gold">{pname(dl)}</b> {tx('must promote one survivor. You return marked.', 'एक को वापस लाएगा। आप चिह्नित लौटेंगे।')}</span></li>}
          {!finalDay && <li className="flex gap-3"><span className="font-display text-xl text-zinc-500">III</span><span><b className="text-zinc-100">{tx('Survive', 'बचे रहें')}</b> — {tx('stay in the Ashylum and fight again tomorrow.', 'ऐशाइलम में रहें, कल फिर लड़ें।')}</span></li>}
          <li className="flex gap-3"><span className="font-display text-xl text-blood">✕</span><span>{tx(`Bottom ${E} are eliminated. Permanently.`, `नीचे के ${E} हमेशा के लिए बाहर।`)}</span></li>
        </ol>
      </section>

      {/* Play */}
      {asPlayer ? (
        <section className="card-ash p-4">
          <AnimatePresence mode="wait">
            {stage === 'brief' && (
              <motion.button key="b" exit={{ opacity: 0 }} className="btn-blood w-full py-4 uppercase tracking-[0.25em]" onClick={() => setStage('play')}>
                {tx('Enter the match', 'मुकाबले में उतरें')}
              </motion.button>
            )}
            {stage === 'play' && (
              <motion.div key="p" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <div className="mb-3 text-center text-xs text-zinc-500">{tx('Prototype: Last Light is playable for every Ashylum game.', 'प्रोटोटाइप: लास्ट लाइट खेलने योग्य है।')}</div>
                <LastLight onEnd={(s) => { setScore(s); setStage('done'); }} />
              </motion.div>
            )}
            {stage === 'done' && (
              <motion.div key="d" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="py-4 text-center">
                <div className="label text-blood/60">{t('yourResult')}</div>
                <div className={`display mt-2 text-8xl ${myRank === 1 ? 'gold-foil' : myRank > pool.length - E ? 'blood-text' : 'text-zinc-100'}`}>#{myRank}</div>
                <div className="text-sm text-zinc-500">{tx('sequence', 'क्रम')} {score} · {pool.length} {tx('players', 'खिलाड़ी')}</div>
                <div className={`mt-4 inline-block rounded-full px-4 py-1.5 text-xs font-bold uppercase tracking-[0.3em] ${myRank === 1 ? 'bg-gold text-ink' : myRank > pool.length - E ? 'bg-blood text-white' : 'border border-zinc-700 text-zinc-300'}`}>
                  {myRank === 1 ? t('promoted') : myRank > pool.length - E ? t('eliminated') : tx('Survived · awaiting Day Leader', 'बचे · नेता का इंतज़ार')}
                </div>
                <div className="mt-5 flex gap-2">
                  <button className="btn-ghost flex-1" onClick={() => { setStage('brief'); setScore(0); }}>{tx('Replay', 'फिर से')}</button>
                  <button className="btn flex-1 border border-gold/40 text-gold" onClick={() => go('leader')}>{tx('Day Leader ceremony', 'नेता समारोह')} →</button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </section>
      ) : (
        <button className="btn w-full border border-blood/40 text-blood" onClick={() => setPreview(true)}>
          {tx('Preview as an Ashylum player', 'ऐशाइलम खिलाड़ी के रूप में देखें')}
        </button>
      )}

      {/* Leaderboard */}
      <section className="card-ash divide-y divide-blood-dark/20">
        <div className="flex items-center justify-between p-4">
          <div className="label text-blood/60">{tx('Ashylum standings', 'ऐशाइलम स्थिति')}</div>
          <div className="text-[10px] uppercase tracking-widest text-zinc-600">{stage === 'done' || !asPlayer ? tx('Live', 'लाइव') : tx('Roster', 'सूची')}</div>
        </div>
        {(stage === 'done' ? ranked : pool.map((id) => ({ id, score: -1 }))).map((r, i) => {
          const elimZone = stage === 'done' && i + 1 > pool.length - E;
          const row = log.ashylum.find((a) => a.id === r.id);
          return (
            <motion.div key={r.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.05 }} className={`flex items-center gap-3 px-4 py-2.5 ${r.id === YOU ? 'bg-blood/10' : ''}`}>
              <div className={`display w-6 text-xl ${stage === 'done' && i === 0 ? 'text-gold' : elimZone ? 'text-blood' : 'text-zinc-600'}`}>{stage === 'done' ? i + 1 : '·'}</div>
              <Avatar id={r.id} size={28} dim={elimZone} ring={r.id === YOU ? 'blood' : undefined} />
              <div className={`flex-1 truncate text-sm ${elimZone ? 'text-zinc-600 line-through' : ''}`}>{pname(r.id)}</div>
              {row?.carry && <span className="chip border-zinc-700 text-zinc-500">{tx('carry-over', 'पिछले दिन से')}</span>}
              {stage === 'done' && <div className="font-mono text-sm text-zinc-400">{r.score}</div>}
            </motion.div>
          );
        })}
      </section>
    </div>
  );
}
