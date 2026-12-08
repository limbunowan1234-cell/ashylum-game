import { AnimatePresence, motion } from 'framer-motion';
import { useMemo, useState } from 'react';
import { Avatar, Countdown, SectionTitle } from '../components/ui';
import LonelyNumber from '../games/LonelyNumber';
import MemoryVault from '../games/MemoryVault';
import { gameById, logs, pname, startOfDay, YOU } from '../data/story';
import { useT } from '../i18n';
import { createRng } from '../sim/rng';
import { BASELINE } from '../sim/types';
import { useApp } from '../store';

type Stage = 'brief' | 'play' | 'sealed' | 'reveal';
type Playable = 'lonely-number' | 'memory-vault';
const MULT = [1, 1, 1.2, 1.2, 1.5];

export default function MainMatch() {
  const { day, deadline, go } = useApp();
  const { t, tx, lang } = useT();
  const log = logs[day - 1];
  const scheduled = gameById(log.mainGame);
  const [game, setGame] = useState<Playable>(log.mainGame === 'memory-vault' ? 'memory-vault' : 'lonely-number');
  const [stage, setStage] = useState<Stage>('brief');
  const [answer, setAnswer] = useState<number | null>(null);
  const you = startOfDay(day).status[YOU];
  const pool = log.main.map((r) => r.id);
  const g = gameById(game);

  const result = useMemo(() => (answer === null ? null : score(game, answer, pool, day)), [answer, game, pool, day]);

  if (you !== 'main')
    return (
      <div className="card mt-6 p-6 text-center">
        <div className="display text-4xl text-blood">{t('demoted')}</div>
        <p className="mt-2 text-sm text-zinc-400">{tx('You are in the Ashylum today and cannot play the Main Match.', 'आज आप ऐशाइलम में हैं और मुख्य मुकाबला नहीं खेल सकते।')}</p>
        <p className="mt-1 text-xs text-zinc-600">{tx('Tip: use the Day picker to view a day where you are in the main game.', 'सुझाव: कोई और दिन चुनें।')}</p>
        <button className="btn-blood mt-5 w-full" onClick={() => go('ashylum')}>{tx('Go to the Ashylum', 'ऐशाइलम जाएँ')}</button>
      </div>
    );

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <div className="label">{t('mainMatch')} · {t('day')} {day}</div>
          <h1 className="display mt-1 text-4xl">{lang === 'hi' ? g.nameHi : g.name}</h1>
        </div>
        <div className="text-right">
          <div className="label mb-1">{t('deadline')} 17:00</div>
          <Countdown target={deadline} size="sm" />
        </div>
      </div>

      <AnimatePresence mode="wait">
        {stage === 'brief' && (
          <motion.div key="brief" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-4">
            {scheduled.id !== game && (
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3 text-xs text-zinc-400">
                Prototype note: today’s scheduled game is <b className="text-zinc-200">{scheduled.name}</b>. Two games are playable in this prototype — pick one below.
              </div>
            )}
            <div className="grid grid-cols-2 gap-2">
              {(['lonely-number', 'memory-vault'] as Playable[]).map((id) => (
                <button key={id} onClick={() => setGame(id)} className={`rounded-xl border p-3 text-left text-sm ${game === id ? 'border-gold bg-gold/10' : 'border-white/10'}`}>
                  <div className="font-bold">{gameById(id).name}</div>
                  <div className="text-xs text-zinc-500">{id === 'lonely-number' ? tx('Interactive · strategy', 'रणनीति') : tx('Solo · memory', 'स्मृति')}</div>
                </button>
              ))}
            </div>
            <div className="card p-5">
              <div className="label mb-2">{t('briefing')}</div>
              <p className="text-zinc-200">{g.blurb}</p>
              <div className="hairline my-4" />
              <div className="label mb-2">{t('rules')}</div>
              <ul className="space-y-1.5 text-sm text-zinc-400">
                {game === 'lonely-number' ? (
                  <>
                    <li>◆ {tx('Choose one number from 1 to 30.', '1 से 30 में से एक अंक चुनें।')}</li>
                    <li>◆ {tx('Unique numbers rank above shared ones; higher beats lower.', 'अनोखे अंक ऊपर; बड़ा अंक जीतता है।')}</li>
                    <li>◆ {tx('Edit freely until the deadline. Only your final pick counts.', 'समय सीमा तक बदल सकते हैं।')}</li>
                  </>
                ) : (
                  <>
                    <li>◆ {tx('Three rounds. Each grid flashes once.', 'तीन राउंड। हर ग्रिड एक बार चमकेगा।')}</li>
                    <li>◆ {tx('One point per correct cell. Max 18.', 'हर सही खाने पर एक अंक।')}</li>
                    <li>◆ {tx('One attempt only — starting commits you.', 'केवल एक प्रयास।')}</li>
                  </>
                )}
                <li>◆ {tx(`Bottom ${day < 5 ? BASELINE.demote[day - 1] : 7} players fall into the Ashylum.`, `नीचे के ${day < 5 ? BASELINE.demote[day - 1] : 7} खिलाड़ी ऐशाइलम में।`)}</li>
              </ul>
            </div>
            <button className="btn-gold w-full py-4 uppercase tracking-[0.2em]" onClick={() => setStage('play')}>{t('play')}</button>
          </motion.div>
        )}

        {stage === 'play' && (
          <motion.div key="play" initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className="card p-4">
            {game === 'lonely-number' ? (
              <LonelyNumber onSubmit={(n) => { setAnswer(n); setStage('sealed'); }} />
            ) : (
              <MemoryVault onSubmit={(s) => { setAnswer(s); setStage('sealed'); }} />
            )}
          </motion.div>
        )}

        {stage === 'sealed' && (
          <motion.div key="sealed" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-5 py-6 text-center">
            <motion.div initial={{ rotateX: 80, y: -40, opacity: 0 }} animate={{ rotateX: 0, y: 0, opacity: 1 }} transition={{ type: 'spring', damping: 14 }} className="mx-auto flex h-36 w-52 items-center justify-center rounded-xl border border-gold/40 bg-gradient-to-b from-ink-600 to-ink-800 shadow-gold">
              <motion.div initial={{ scale: 2.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.45, type: 'spring', damping: 10 }} className="flex h-16 w-16 items-center justify-center rounded-full bg-blood font-display text-2xl text-white shadow-blood">A</motion.div>
            </motion.div>
            <div>
              <div className="display text-4xl gold-foil">{t('submitted')}</div>
              <p className="mx-auto mt-2 max-w-xs text-sm text-zinc-400">{t('submittedSub')}</p>
              <p className="mt-3 font-mono text-xs text-zinc-500">
                {game === 'lonely-number' ? `${tx('Your number', 'आपका अंक')}: ${answer}` : `${tx('Score', 'स्कोर')}: ${answer}/18`} · {tx('receipt', 'रसीद')} #{(day * 7919 + (answer ?? 0) * 31).toString(16).toUpperCase()}
              </p>
            </div>
            <button className="btn-ghost w-full" onClick={() => setStage('reveal')}>
              {tx('Skip to reveal (prototype)', 'सीधे नतीजा (प्रोटोटाइप)')} →
            </button>
          </motion.div>
        )}

        {stage === 'reveal' && result && (
          <motion.div key="reveal" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
            <Reveal result={result} day={day} game={game} answer={answer!} />
            <div className="flex gap-2">
              <button className="btn-ghost flex-1" onClick={() => { setStage('brief'); setAnswer(null); }}>{tx('Replay', 'फिर से')}</button>
              <button className="btn-gold flex-1" onClick={() => go('results')}>{tx('Day results', 'दिन के नतीजे')}</button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

type Scored = { rows: { id: number; value: number; unique?: boolean }[]; myRank: number; points: number; demoteFrom: number; hist?: number[] };

function score(game: Playable, answer: number, pool: number[], day: number): Scored {
  const rng = createRng(day * 101 + (game === 'lonely-number' ? 7 : 13));
  const others = pool.filter((id) => id !== YOU);
  let rows: Scored['rows'];
  let hist: number[] | undefined;
  if (game === 'lonely-number') {
    const picks = new Map<number, number>();
    picks.set(YOU, answer);
    for (const id of others) {
      const r = rng.next();
      const n = r < 0.55 ? rng.int(22, 30) : r < 0.85 ? rng.int(12, 21) : rng.int(1, 11);
      picks.set(id, n);
    }
    const count = new Map<number, number>();
    for (const n of picks.values()) count.set(n, (count.get(n) ?? 0) + 1);
    hist = Array.from({ length: 30 }, (_, i) => count.get(i + 1) ?? 0);
    rows = [...picks.entries()]
      .map(([id, value]) => ({ id, value, unique: count.get(value) === 1 }))
      .sort((a, b) => Number(b.unique) - Number(a.unique) || b.value - a.value || (a.id === YOU ? -1 : 1));
  } else {
    rows = [{ id: YOU, value: answer }, ...others.map((id) => ({ id, value: Math.max(0, Math.min(18, Math.round(rng.normal(12.5, 3)))) }))].sort((a, b) => b.value - a.value || (a.id === YOU ? -1 : 1));
  }
  const n = rows.length;
  const myRank = rows.findIndex((r) => r.id === YOU) + 1;
  const points = ((100 * (n - myRank)) / (n - 1)) * MULT[day - 1];
  const demoteFrom = day < 5 ? n - BASELINE.demote[day - 1] + 1 : 5;
  return { rows, myRank, points, demoteFrom, hist };
}

function Reveal({ result, day, game, answer }: { result: Scored; day: number; game: Playable; answer: number }) {
  const { t, tx } = useT();
  const safe = result.myRank < result.demoteFrom;
  return (
    <>
      <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.6 }} className={`relative overflow-hidden rounded-2xl border p-6 text-center ${safe ? 'border-gold/40 bg-gradient-to-b from-gold/10 to-ink-800' : 'border-blood/50 bg-gradient-to-b from-blood-deep to-black'}`}>
        <div className="label">{t('yourResult')}</div>
        <motion.div initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.4 }} className={`display mt-2 text-8xl ${safe ? 'gold-foil' : 'blood-text'}`}>
          #{result.myRank}
        </motion.div>
        <div className="text-sm text-zinc-400">{tx('of', 'में से')} {result.rows.length}</div>
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.9 }} className="mt-4 font-mono text-2xl text-emerald-400">
          +{result.points.toFixed(1)} {t('points')}
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.3 }} className={`mt-4 inline-block rounded-full px-4 py-1.5 text-xs font-bold uppercase tracking-[0.25em] ${safe ? 'bg-gold text-ink' : 'bg-blood text-white'}`}>
          {day === 5 ? (safe ? tx('Championship seat', 'चैंपियनशिप सीट') : tx('Ashylum Final', 'ऐशाइलम फ़ाइनल')) : safe ? t('safe') : t('demoted')}
        </motion.div>
      </motion.div>

      {game === 'lonely-number' && result.hist && (
        <div className="card p-4">
          <div className="label mb-3">{tx('Every pick, revealed', 'सभी चुनाव')}</div>
          <div className="flex h-24 items-end gap-[3px]">
            {result.hist.map((c, i) => (
              <div key={i} className="flex flex-1 flex-col items-center gap-1">
                <motion.div
                  initial={{ height: 0 }}
                  animate={{ height: `${c * 22}px` }}
                  transition={{ delay: 0.03 * i }}
                  className={`w-full rounded-sm ${i + 1 === answer ? 'bg-volt' : c === 1 ? 'bg-gold' : c > 1 ? 'bg-zinc-600' : 'bg-transparent'}`}
                />
              </div>
            ))}
          </div>
          <div className="mt-1 flex justify-between font-mono text-[10px] text-zinc-600"><span>1</span><span>15</span><span>30</span></div>
          <div className="mt-2 flex gap-3 text-[11px] text-zinc-500">
            <span><i className="mr-1 inline-block h-2 w-2 rounded-sm bg-gold" />{tx('unique', 'अनोखा')}</span>
            <span><i className="mr-1 inline-block h-2 w-2 rounded-sm bg-zinc-600" />{tx('shared', 'साझा')}</span>
            <span><i className="mr-1 inline-block h-2 w-2 rounded-sm bg-volt" />{tx('you', 'आप')}</span>
          </div>
        </div>
      )}

      <div className="card divide-y divide-white/5">
        <div className="p-3"><SectionTitle kicker={t('mainMatch')} title={tx('Live ranking', 'लाइव रैंकिंग')} /></div>
        {result.rows.map((r, i) => (
          <div key={r.id}>
            {i + 1 === result.demoteFrom && (
              <div className="flex items-center gap-2 bg-blood/10 px-4 py-1 text-[10px] font-bold uppercase tracking-[0.25em] text-blood">
                <span className="hairline-red flex-1" />{day === 5 ? tx('Qualification line', 'योग्यता रेखा') : t('demotionLine')}<span className="hairline-red flex-1" />
              </div>
            )}
            <motion.div initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.02 * i }} className={`flex items-center gap-3 px-4 py-2 ${r.id === YOU ? 'bg-volt/10' : ''} ${i + 1 >= result.demoteFrom ? 'opacity-80' : ''}`}>
              <div className={`display w-6 text-xl ${i === 0 ? 'text-gold' : i + 1 >= result.demoteFrom ? 'text-blood' : 'text-zinc-500'}`}>{i + 1}</div>
              <Avatar id={r.id} size={26} />
              <div className={`flex-1 truncate text-sm ${r.id === YOU ? 'font-bold text-volt' : ''}`}>{pname(r.id)}</div>
              <div className={`font-mono text-sm ${r.unique === false ? 'text-zinc-600 line-through' : 'text-zinc-300'}`}>{r.value}</div>
            </motion.div>
          </div>
        ))}
      </div>
    </>
  );
}
