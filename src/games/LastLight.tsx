import { motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { useT } from '../i18n';

const PADS = ['◆', '▲', '●', '■'];

/** Ashylum game: a sequence grows by one each round until you make a mistake. Score = longest sequence repeated. */
export default function LastLight({ onEnd }: { onEnd: (score: number) => void }) {
  const { tx } = useT();
  const [seq, setSeq] = useState<number[]>([]);
  const [showing, setShowing] = useState(-1);
  const [input, setInput] = useState<number[]>([]);
  const [state, setState] = useState<'idle' | 'show' | 'input' | 'dead'>('idle');
  const [flash, setFlash] = useState<number | null>(null);
  const timers = useRef<number[]>([]);

  const playSeq = (s: number[]) => {
    setState('show');
    setInput([]);
    s.forEach((p, i) => {
      timers.current.push(window.setTimeout(() => setShowing(p), 650 * i + 400));
      timers.current.push(window.setTimeout(() => setShowing(-1), 650 * i + 400 + 420));
    });
    timers.current.push(window.setTimeout(() => setState('input'), 650 * s.length + 500));
  };
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const start = () => {
    const s = [rand(), rand(), rand()];
    setSeq(s);
    playSeq(s);
  };

  const press = (p: number) => {
    if (state !== 'input') return;
    setFlash(p);
    setTimeout(() => setFlash(null), 160);
    const next = [...input, p];
    if (seq[next.length - 1] !== p) {
      setState('dead');
      if (navigator.vibrate) navigator.vibrate([60, 40, 120]);
      setTimeout(() => onEnd(seq.length - 1), 1200);
      return;
    }
    setInput(next);
    if (next.length === seq.length) {
      const s = [...seq, rand()];
      setSeq(s);
      setTimeout(() => playSeq(s), 500);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div className="label text-blood/70">{tx('Sequence', 'क्रम')} {seq.length || '—'}</div>
        <div className={`text-xs font-bold uppercase tracking-[0.25em] ${state === 'show' ? 'text-blood' : state === 'input' ? 'text-zinc-200' : state === 'dead' ? 'text-blood' : 'text-zinc-500'}`}>
          {state === 'show' ? tx('Watch', 'देखें') : state === 'input' ? `${input.length}/${seq.length}` : state === 'dead' ? tx('Broken', 'टूट गया') : tx('Ready', 'तैयार')}
        </div>
      </div>
      <div className="mx-auto grid max-w-[280px] grid-cols-2 gap-3">
        {PADS.map((sym, i) => {
          const lit = showing === i || flash === i;
          return (
            <motion.button
              key={i}
              onClick={() => press(i)}
              animate={lit ? { scale: 1.05, boxShadow: '0 0 40px rgba(229,56,59,.8)' } : { scale: 1, boxShadow: '0 0 0 rgba(0,0,0,0)' }}
              transition={{ duration: 0.12 }}
              className={`flex aspect-square items-center justify-center rounded-2xl border text-5xl transition-colors ${lit ? 'border-blood bg-blood text-black' : state === 'dead' ? 'border-blood-dark/30 bg-black text-blood-dark/40' : 'border-blood-dark/50 bg-blood-deep/40 text-blood/70'}`}
            >
              {sym}
            </motion.button>
          );
        })}
      </div>
      {state === 'idle' && (
        <button className="btn-blood w-full py-4 uppercase tracking-[0.25em]" onClick={start}>
          {tx('Light it', 'शुरू करें')}
        </button>
      )}
    </div>
  );
}
const rand = () => Math.floor(Math.random() * 4);
