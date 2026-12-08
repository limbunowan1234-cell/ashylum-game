import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useMemo, useState } from 'react';
import { useT } from '../i18n';

const ROUNDS = [4, 6, 8];
const SIZE = 16;

/** Solo skill game: a grid flashes once, rebuild it. One attempt — starting it commits you. */
export default function MemoryVault({ onSubmit }: { onSubmit: (score: number) => void }) {
  const { tx } = useT();
  const [round, setRound] = useState(-1);
  const [phase, setPhase] = useState<'show' | 'recall' | 'check'>('show');
  const [picked, setPicked] = useState<number[]>([]);
  const [score, setScore] = useState(0);

  const pattern = useMemo(() => {
    if (round < 0) return [];
    const cells = Array.from({ length: SIZE }, (_, i) => i).sort(() => Math.random() - 0.5);
    return cells.slice(0, ROUNDS[round]);
  }, [round]);

  useEffect(() => {
    if (round < 0) return;
    setPhase('show');
    setPicked([]);
    const t = setTimeout(() => setPhase('recall'), 1500 + ROUNDS[round] * 120);
    return () => clearTimeout(t);
  }, [round]);

  useEffect(() => {
    if (phase !== 'recall' || picked.length < pattern.length) return;
    const correct = picked.filter((p) => pattern.includes(p)).length;
    setScore((s) => s + correct);
    setPhase('check');
    const t = setTimeout(() => {
      if (round + 1 < ROUNDS.length) setRound(round + 1);
      else onSubmit(score + correct);
    }, 1100);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [picked, phase]);

  if (round < 0)
    return (
      <div className="space-y-4 text-center">
        <div className="rounded-xl border border-blood/30 bg-blood/5 p-4 text-sm text-zinc-300">
          {tx('Single attempt. The timer starts the moment you begin and cannot be paused or restarted.', 'केवल एक प्रयास। शुरू करते ही टाइमर चलेगा।')}
        </div>
        <button className="btn-volt w-full py-4 uppercase tracking-[0.2em]" onClick={() => setRound(0)}>
          {tx('Begin attempt', 'प्रयास शुरू करें')}
        </button>
      </div>
    );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="label">
          {tx('Round', 'राउंड')} {round + 1}/{ROUNDS.length}
        </div>
        <AnimatePresence mode="wait">
          <motion.div key={phase} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className={`text-xs font-bold uppercase tracking-widest ${phase === 'show' ? 'text-gold' : phase === 'recall' ? 'text-volt' : 'text-zinc-400'}`}>
            {phase === 'show' ? tx('Memorise', 'याद करें') : phase === 'recall' ? `${tx('Rebuild', 'दोबारा बनाएँ')} ${picked.length}/${pattern.length}` : `+${picked.filter((p) => pattern.includes(p)).length}`}
          </motion.div>
        </AnimatePresence>
        <div className="font-mono text-sm text-zinc-300">{score}</div>
      </div>
      <div className="mx-auto grid max-w-xs grid-cols-4 gap-2">
        {Array.from({ length: SIZE }, (_, i) => {
          const lit = phase === 'show' && pattern.includes(i);
          const chosen = picked.includes(i);
          const reveal = phase === 'check';
          const right = reveal && pattern.includes(i);
          const wrong = reveal && chosen && !pattern.includes(i);
          return (
            <motion.button
              key={`${round}-${i}`}
              disabled={phase !== 'recall' || chosen}
              onClick={() => setPicked((p) => [...p, i])}
              animate={lit ? { scale: [1, 1.06, 1], backgroundColor: '#D4AF37' } : { scale: 1 }}
              transition={{ duration: 0.4 }}
              className={`aspect-square rounded-xl border transition-colors ${
                lit ? 'border-gold shadow-gold' : wrong ? 'border-blood bg-blood/40' : right ? 'border-gold/60 bg-gold/30' : chosen ? 'border-volt bg-volt/40' : 'border-white/[0.07] bg-white/[0.03]'
              }`}
            />
          );
        })}
      </div>
    </div>
  );
}
