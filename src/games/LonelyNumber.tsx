import { motion } from 'framer-motion';
import { useState } from 'react';
import { HoldButton } from '../components/ui';
import { useT } from '../i18n';

/** Interactive game: pick 1–30; the highest number nobody else picked wins. Editable until the deadline. */
export default function LonelyNumber({ onSubmit }: { onSubmit: (pick: number) => void }) {
  const { tx } = useT();
  const [pick, setPick] = useState<number | null>(null);
  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-volt/20 bg-volt/5 p-3 text-xs text-zinc-300">
        <b className="text-volt">{tx('Alliance intel', 'गठबंधन सूचना')}:</b> {tx('The Tea Room is spreading across 24–28. You agreed to take 25.', 'आपका गठबंधन 24–28 में बँट रहा है। आपने 25 लेने का वादा किया।')}
      </div>
      <div className="grid grid-cols-6 gap-2">
        {Array.from({ length: 30 }, (_, i) => i + 1).map((n) => {
          const on = pick === n;
          return (
            <motion.button
              key={n}
              whileTap={{ scale: 0.9 }}
              onClick={() => setPick(n)}
              className={`aspect-square rounded-xl border font-display text-2xl transition ${
                on ? 'border-gold bg-gold text-ink shadow-gold' : n >= 24 ? 'border-white/15 bg-white/[0.06] text-zinc-100' : 'border-white/[0.06] bg-black/30 text-zinc-400'
              }`}
            >
              {n}
            </motion.button>
          );
        })}
      </div>
      <div className="flex items-center justify-between text-xs text-zinc-500">
        <span>{tx('You can change your pick until 17:00.', '17:00 तक बदल सकते हैं।')}</span>
        <span className="font-mono text-zinc-300">{pick ? `${tx('Pick', 'चुना')}: ${pick}` : '—'}</span>
      </div>
      <HoldButton label={tx('Hold to seal your number', 'अंक मुहरबंद करने के लिए दबाए रखें')} disabled={pick === null} onComplete={() => pick && onSubmit(pick)} />
    </div>
  );
}
