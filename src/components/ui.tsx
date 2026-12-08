import { animate, motion, useMotionValue, useTransform } from 'framer-motion';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { cast, players, YOU } from '../data/story';
import { useT } from '../i18n';
import type { Status } from '../sim/types';

export function Avatar({ id, size = 40, dim = false, ring }: { id: number; size?: number; dim?: boolean; ring?: 'gold' | 'blood' | 'volt' }) {
  const p = players[id];
  const hue = cast(id).hue;
  const ringCls = ring === 'gold' ? 'ring-2 ring-gold shadow-gold' : ring === 'blood' ? 'ring-2 ring-blood shadow-blood' : ring === 'volt' ? 'ring-2 ring-volt' : 'ring-1 ring-white/10';
  return (
    <div
      className={`relative flex shrink-0 items-center justify-center rounded-full font-display ${ringCls} ${dim ? 'grayscale opacity-50' : ''}`}
      style={{
        width: size,
        height: size,
        fontSize: size * 0.42,
        background: `radial-gradient(circle at 30% 25%, hsl(${hue} 55% 42%), hsl(${hue} 60% 14%) 70%)`,
      }}
      aria-label={p.name}
    >
      <span className="text-white/90">{p.name.slice(0, 2).toUpperCase()}</span>
      {id === YOU && <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-ink bg-volt" />}
    </div>
  );
}

export function useCountdown(target: number) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const i = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(i);
  }, []);
  const ms = Math.max(0, target - now);
  const h = Math.floor(ms / 3.6e6);
  const m = Math.floor((ms % 3.6e6) / 6e4);
  const s = Math.floor((ms % 6e4) / 1000);
  return { h, m, s, ms };
}

export function Countdown({ target, size = 'lg', tone = 'volt' }: { target: number; size?: 'sm' | 'lg'; tone?: 'volt' | 'blood' }) {
  const { h, m, s, ms } = useCountdown(target);
  const urgent = ms < 3.6e6;
  const color = tone === 'blood' || urgent ? 'text-blood' : 'text-volt';
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    <div className={`font-mono font-bold tabular-nums ${color} ${size === 'lg' ? 'text-4xl sm:text-5xl' : 'text-lg'} ${urgent ? 'animate-pulse' : ''}`}>
      {pad(h)}
      <span className="opacity-40">:</span>
      {pad(m)}
      <span className="opacity-40">:</span>
      {pad(s)}
    </div>
  );
}

/** Press-and-hold confirmation — prevents accidental submissions and adds ceremony. */
export function HoldButton({
  label,
  onComplete,
  tone = 'gold',
  duration = 1400,
  disabled,
}: {
  label: string;
  onComplete: () => void;
  tone?: 'gold' | 'blood' | 'volt';
  duration?: number;
  disabled?: boolean;
}) {
  const progress = useMotionValue(0);
  const width = useTransform(progress, (v) => `${v * 100}%`);
  const ctrl = useRef<ReturnType<typeof animate> | null>(null);
  const done = useRef(false);
  const start = () => {
    if (disabled) return;
    done.current = false;
    ctrl.current?.stop();
    ctrl.current = animate(progress, 1, {
      duration: (duration * (1 - progress.get())) / 1000,
      ease: 'linear',
      onComplete: () => {
        done.current = true;
        if (navigator.vibrate) navigator.vibrate(40);
        onComplete();
      },
    });
  };
  const stop = () => {
    if (done.current) return;
    ctrl.current?.stop();
    ctrl.current = animate(progress, 0, { duration: 0.25 });
  };
  const base = tone === 'gold' ? 'border-gold/60 text-gold' : tone === 'blood' ? 'border-blood/60 text-blood' : 'border-volt/60 text-volt';
  const fill = tone === 'gold' ? 'bg-gold' : tone === 'blood' ? 'bg-blood' : 'bg-volt';
  return (
    <button
      type="button"
      disabled={disabled}
      onPointerDown={start}
      onPointerUp={stop}
      onPointerLeave={stop}
      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && !e.repeat && start()}
      onKeyUp={stop}
      className={`relative w-full select-none overflow-hidden rounded-xl border-2 bg-black/40 px-4 py-4 text-sm font-bold uppercase tracking-[0.2em] ${base} disabled:opacity-30`}
    >
      <motion.span className={`absolute inset-y-0 left-0 ${fill} opacity-90`} style={{ width }} />
      <span className="relative mix-blend-difference text-white">{label}</span>
    </button>
  );
}

export function NumberRoll({ value, decimals = 0, className = '' }: { value: number; decimals?: number; className?: string }) {
  const mv = useMotionValue(0);
  const [display, setDisplay] = useState('0');
  useEffect(() => {
    const c = animate(mv, value, { duration: 1.1, ease: [0.16, 1, 0.3, 1] as const, onUpdate: (v) => setDisplay(v.toFixed(decimals)) });
    return () => c.stop();
  }, [value, decimals, mv]);
  return <span className={className}>{display}</span>;
}

export function StatusChip({ status, marked }: { status: Status; marked?: boolean }) {
  const { t } = useT();
  if (marked)
    return <span className="chip border-gold/50 bg-gold/10 text-gold">◆ {t('marked')}</span>;
  const map: Record<Status, [string, string]> = {
    main: ['border-volt/40 bg-volt/10 text-volt', t('inGame')],
    ashylum: ['border-blood/50 bg-blood/10 text-blood', t('ashylum')],
    eliminated: ['border-zinc-600 bg-zinc-800/60 text-zinc-400', t('eliminated')],
    finalist: ['border-gold/50 bg-gold/10 text-gold', t('finalist')],
    champion: ['border-gold bg-gold text-ink', t('champion')],
  };
  const [cls, label] = map[status];
  return <span className={`chip ${cls}`}>{label}</span>;
}

export function Delta({ value }: { value: number }) {
  if (Math.abs(value) < 0.05) return <span className="text-zinc-500">±0</span>;
  return <span className={value > 0 ? 'text-emerald-400' : 'text-blood'}>{value > 0 ? '+' : ''}{value.toFixed(value % 1 ? 1 : 0)}</span>;
}

export function SectionTitle({ kicker, title, right }: { kicker?: string; title: ReactNode; right?: ReactNode }) {
  return (
    <div className="mb-3 flex items-end justify-between gap-3">
      <div>
        {kicker && <div className="label mb-1">{kicker}</div>}
        <h2 className="display text-2xl text-zinc-100">{title}</h2>
      </div>
      {right}
    </div>
  );
}

export function Sparkline({ values, color = '#D4AF37', w = 64, h = 20 }: { values: number[]; color?: string; w?: number; h?: number }) {
  if (values.length < 2) return <div style={{ width: w, height: h }} className="flex items-center text-[10px] text-zinc-600">—</div>;
  const pts = values.map((v, i) => `${(i / (values.length - 1)) * w},${h - v * (h - 2) - 1}`).join(' ');
  return (
    <svg width={w} height={h} className="overflow-visible">
      <polyline points={pts} fill="none" stroke={color} strokeWidth={1.6} strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={w} cy={h - values[values.length - 1] * (h - 2) - 1} r={2.2} fill={color} />
    </svg>
  );
}

export const fadeUp = {
  initial: { opacity: 0, y: 14 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -10 },
  transition: { duration: 0.35, ease: [0.16, 1, 0.3, 1] as const },
};

export function Stagger({ children, delay = 0.05, className = '' }: { children: ReactNode; delay?: number; className?: string }) {
  return (
    <motion.div className={className} initial="hidden" animate="show" variants={{ show: { transition: { staggerChildren: delay } } }}>
      {children}
    </motion.div>
  );
}
export const staggerItem = {
  hidden: { opacity: 0, y: 10 },
  show: { opacity: 1, y: 0, transition: { duration: 0.35, ease: [0.16, 1, 0.3, 1] as const } },
};

/** Full-screen overlays render at <body> so page transitions can never trap position: fixed. */
export function Portal({ children }: { children: ReactNode }) {
  return createPortal(children, document.body);
}
