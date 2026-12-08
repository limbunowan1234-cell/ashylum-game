import { AnimatePresence, motion } from 'framer-motion';
import { lazy, Suspense, useState, type ReactElement } from 'react';
import { LangContext, useT } from './i18n';
import { AppProvider, useApp, type Screen } from './store';
import { startOfDay, YOU } from './data/story';
import Landing from './screens/Landing';
import Dashboard from './screens/Dashboard';
import MainMatch from './screens/MainMatch';
import AshylumMatch from './screens/AshylumMatch';
import Results from './screens/Results';
import DayLeader from './screens/DayLeader';
import Chat from './screens/Chat';
import Admin from './screens/Admin';
import Rules from './screens/Rules';

const SimLab = lazy(() => import('./screens/SimLab'));

export default function App() {
  return (
    <AppProvider>
      <LangBridge />
    </AppProvider>
  );
}

function LangBridge() {
  const { lang } = useApp();
  return (
    <LangContext.Provider value={lang}>
      <Shell />
    </LangContext.Provider>
  );
}

const WIDE: Screen[] = ['admin', 'sim'];

function Shell() {
  const { screen, lang, quiet } = useApp();
  const ash = screen === 'ashylum';
  const wide = WIDE.includes(screen);
  const screens: Record<Screen, ReactElement> = {
    landing: <Landing />,
    dashboard: <Dashboard />,
    main: <MainMatch />,
    ashylum: <AshylumMatch />,
    results: <Results />,
    leader: <DayLeader />,
    chat: <Chat />,
    admin: <Admin />,
    sim: (
      <Suspense fallback={<div className="py-20 text-center text-sm text-zinc-500">Loading simulation…</div>}>
        <SimLab />
      </Suspense>
    ),
    rules: <Rules />,
  };
  return (
    <div lang={lang} className={`min-h-screen transition-colors duration-700 ${ash ? 'bg-ashylum grain vignette' : 'bg-stage'} ${lang === 'hi' ? 'hi' : ''}`}>
      {ash && <div className="pointer-events-none fixed inset-x-0 top-0 z-[58] h-24 animate-scan bg-gradient-to-b from-transparent via-blood/[0.06] to-transparent" />}
      {screen !== 'landing' && <TopBar />}
      {quiet && screen !== 'landing' && (
        <div className="sticky top-[57px] z-30 flex items-center justify-center gap-2 border-b border-volt/20 bg-volt/10 py-1.5 text-[11px] font-semibold uppercase tracking-[0.25em] text-volt backdrop-blur">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-volt" /> Quiet period · lobby muted
        </div>
      )}
      <main className={`mx-auto px-4 pb-28 ${screen === 'landing' ? 'max-w-lg px-0' : wide ? 'max-w-6xl pt-4' : 'max-w-lg pt-4'}`}>
        <AnimatePresence mode="wait">
          <motion.div
            key={screen}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] as const }}
          >
            {screens[screen]}
          </motion.div>
        </AnimatePresence>
      </main>
      {screen !== 'landing' && <BottomNav />}
    </div>
  );
}

function TopBar() {
  const { day, setDay, lang, setLang, go, screen } = useApp();
  const { t } = useT();
  const [open, setOpen] = useState(false);
  const ash = screen === 'ashylum';
  return (
    <header className={`sticky top-0 z-40 border-b backdrop-blur-xl ${ash ? 'border-blood-dark/40 bg-black/70' : 'border-white/[0.06] bg-ink/75'}`}>
      <div className={`mx-auto flex h-14 items-center justify-between gap-2 px-4 ${WIDE.includes(screen) ? 'max-w-6xl' : 'max-w-lg'}`}>
        <button onClick={() => go('dashboard')} className="flex items-baseline gap-2">
          <span className={`display text-2xl ${ash ? 'blood-text animate-flicker' : 'gold-foil'}`}>ASHYLUM</span>
          <span className="hidden text-[10px] uppercase tracking-[0.3em] text-zinc-500 sm:inline">{t('brandSub')}</span>
        </button>
        <div className="flex items-center gap-1.5">
          <button onClick={() => setOpen((o) => !o)} className="chip border-white/15 bg-white/5 text-zinc-200" aria-expanded={open}>
            {t('day')} {day}/5 <span className="text-zinc-500">▾</span>
          </button>
          <button onClick={() => setLang(lang === 'en' ? 'hi' : 'en')} className="chip border-gold/30 bg-gold/5 text-gold" aria-label="Toggle language">
            {lang === 'en' ? 'हिं' : 'EN'}
          </button>
        </div>
      </div>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden border-t border-white/5 bg-ink-800/95"
          >
            <ProtoControls onDone={() => setOpen(false)} day={day} setDay={setDay} />
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}

function ProtoControls({ day, setDay, onDone }: { day: number; setDay: (d: number) => void; onDone: () => void }) {
  const { quiet, setQuiet } = useApp();
  const { t } = useT();
  const you = startOfDay(day).status[YOU];
  return (
    <div className="mx-auto max-w-lg space-y-3 px-4 py-3">
      <div className="label">{t('prototype')} · jump to day</div>
      <div className="grid grid-cols-5 gap-2">
        {[1, 2, 3, 4, 5].map((d) => (
          <button
            key={d}
            onClick={() => {
              setDay(d);
              onDone();
            }}
            className={`rounded-lg border py-2 font-display text-xl ${d === day ? 'border-gold bg-gold/15 text-gold' : 'border-white/10 text-zinc-400'}`}
          >
            {d}
          </button>
        ))}
      </div>
      <div className="flex items-center justify-between text-xs text-zinc-400">
        <span>
          Your status at start of Day {day}: <b className="text-zinc-200">{you}</b>
        </span>
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={quiet} onChange={(e) => setQuiet(e.target.checked)} className="accent-volt" /> Quiet period
        </label>
      </div>
    </div>
  );
}

function BottomNav() {
  const { screen, go } = useApp();
  const { t } = useT();
  const [more, setMore] = useState(false);
  const items: { s: Screen; icon: string; label: string }[] = [
    { s: 'dashboard', icon: '◉', label: t('home') },
    { s: 'main', icon: '◈', label: t('mainMatch').split(' ')[0] },
    { s: 'ashylum', icon: '▼', label: t('ashylum') },
    { s: 'results', icon: '☰', label: t('results') },
    { s: 'chat', icon: '✉', label: t('chat') },
  ];
  const extra: { s: Screen; label: string; sub: string }[] = [
    { s: 'leader', label: t('dayLeader'), sub: 'Promotion ceremony' },
    { s: 'rules', label: t('rules'), sub: 'Full rulebook' },
    { s: 'admin', label: t('admin'), sub: 'Host / admin view' },
    { s: 'sim', label: t('simLab'), sub: 'Balance simulation & charts' },
    { s: 'landing', label: 'Entry screen', sub: 'Registration flow' },
  ];
  const ash = screen === 'ashylum';
  return (
    <>
      <AnimatePresence>
        {more && (
          <motion.div className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setMore(false)}>
            <motion.div
              initial={{ y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 40, opacity: 0 }}
              className="absolute inset-x-3 bottom-24 mx-auto max-w-md space-y-1 rounded-2xl border border-white/10 bg-ink-700 p-2"
              onClick={(e) => e.stopPropagation()}
            >
              {extra.map((e) => (
                <button
                  key={e.s}
                  onClick={() => {
                    go(e.s);
                    setMore(false);
                  }}
                  className="flex w-full items-center justify-between rounded-xl px-4 py-3 text-left hover:bg-white/5"
                >
                  <span className="font-semibold">{e.label}</span>
                  <span className="text-xs text-zinc-500">{e.sub}</span>
                </button>
              ))}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      <nav className={`fixed inset-x-0 bottom-0 z-50 border-t pb-[env(safe-area-inset-bottom)] backdrop-blur-xl ${ash ? 'border-blood-dark/40 bg-black/80' : 'border-white/[0.06] bg-ink/85'}`}>
        <div className="mx-auto grid max-w-lg grid-cols-6">
          {items.map((it) => {
            const active = screen === it.s;
            const activeColor = it.s === 'ashylum' ? 'text-blood' : 'text-gold';
            return (
              <button key={it.s} onClick={() => go(it.s)} className={`relative flex flex-col items-center gap-0.5 py-2.5 text-[10px] font-semibold uppercase tracking-wider ${active ? activeColor : 'text-zinc-500'}`}>
                {active && <motion.span layoutId="nav" className={`absolute inset-x-3 top-0 h-0.5 rounded-full ${it.s === 'ashylum' ? 'bg-blood' : 'bg-gold'}`} />}
                <span className="text-lg leading-none">{it.icon}</span>
                <span className="max-w-full truncate px-0.5">{it.label}</span>
              </button>
            );
          })}
          <button onClick={() => setMore((m) => !m)} className={`flex flex-col items-center gap-0.5 py-2.5 text-[10px] font-semibold uppercase tracking-wider ${['leader', 'admin', 'sim', 'rules'].includes(screen) ? 'text-gold' : 'text-zinc-500'}`}>
            <span className="text-lg leading-none">⋯</span>
            {t('more')}
          </button>
        </div>
      </nav>
    </>
  );
}
