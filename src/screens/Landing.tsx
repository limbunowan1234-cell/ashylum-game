import { AnimatePresence, motion } from 'framer-motion';
import { useState } from 'react';
import { HoldButton, Portal } from '../components/ui';
import { useT } from '../i18n';
import { useApp } from '../store';

export default function Landing() {
  const { t, tx, lang } = useT();
  const { go, setLang, setJoined } = useApp();
  const [step, setStep] = useState<number | null>(null);
  const [name, setName] = useState('');
  const [hue, setHue] = useState(42);
  const [agree, setAgree] = useState(false);

  const rules = [
    { n: '01', h: tx('Main Match', 'मुख्य मुकाबला'), b: tx('Every day, every active player competes in one strategy, logic, memory or risk game. Play any time before the deadline.', 'हर दिन सभी सक्रिय खिलाड़ी एक रणनीति, तर्क, स्मृति या जोखिम खेल में भिड़ते हैं। समय सीमा से पहले कभी भी खेलें।') },
    { n: '02', h: tx('The Ashylum', 'ऐशाइलम'), b: tx('The bottom group falls into the Ashylum. Win the comeback match to return. Finish last and you are out.', 'सबसे नीचे के खिलाड़ी ऐशाइलम में गिरते हैं। वापसी मुकाबला जीतें और लौटें। आख़िरी रहे तो बाहर।') },
    { n: '03', h: tx('The Day Leader', 'दिन का नेता'), b: tx('The day’s best player must bring one Ashylum player back. That player returns marked.', 'दिन का सबसे अच्छा खिलाड़ी एक खिलाड़ी को ऐशाइलम से वापस लाता है। वह चिह्नित होकर लौटता है।') },
    { n: '04', h: tx('No votes', 'कोई वोट नहीं'), b: tx('Nobody votes anybody out. Points, rankings and results decide everything. Alliances can only help you play.', 'कोई किसी को वोट से बाहर नहीं करता। अंक, रैंक और नतीजे ही सब तय करते हैं।') },
    { n: '05', h: tx('Day 5', 'पाँचवाँ दिन'), b: tx('Main Match, Ashylum Final, then the Championship. Five finalists. One champion.', 'मुख्य मुकाबला, ऐशाइलम फ़ाइनल, फिर चैंपियनशिप। पाँच फ़ाइनलिस्ट। एक चैंपियन।') },
  ];

  return (
    <div className="relative min-h-screen overflow-hidden">
      {/* Hero */}
      <section className="relative flex min-h-[92vh] flex-col justify-end px-6 pb-10 pt-16">
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute left-1/2 top-[-20%] h-[70vh] w-[140%] -translate-x-1/2 rounded-[50%] bg-[radial-gradient(ellipse_at_center,rgba(212,175,55,.18),transparent_60%)]" />
          <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-ink via-ink/80 to-transparent" />
          <GridLines />
        </div>
        <div className="absolute right-5 top-5 z-10">
          <button onClick={() => setLang(lang === 'en' ? 'hi' : 'en')} className="chip border-gold/30 bg-black/40 text-gold">
            {t('language')}
          </button>
        </div>
        <motion.div initial={{ opacity: 0, letterSpacing: '0.6em' }} animate={{ opacity: 1, letterSpacing: '0.35em' }} transition={{ duration: 1.6 }} className="relative mb-4 text-[11px] font-semibold uppercase text-gold/80">
          Season 01 · 24 Players
        </motion.div>
        <motion.h1 initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] as const }} className="relative display text-[22vw] leading-[0.85] sm:text-[8.5rem]">
          <span className="gold-foil">ASHY</span>
          <span className="blood-text">LUM</span>
          <span className="pointer-events-none absolute inset-0 overflow-hidden">
            <span className="absolute inset-y-0 w-1/3 animate-sweep bg-gradient-to-r from-transparent via-white/40 to-transparent mix-blend-overlay" />
          </span>
        </motion.h1>
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 }} className="relative mt-4 max-w-sm text-lg text-zinc-300">
          {t('tagline')}
        </motion.p>
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.9 }} className="relative mt-8 flex flex-col gap-3">
          <button className="btn-gold py-4 text-base uppercase tracking-[0.2em]" onClick={() => setStep(0)}>
            {t('enter')}
          </button>
          <a href="#rules" className="btn-ghost">{t('howItWorks')} ↓</a>
        </motion.div>
      </section>

      {/* Rules carousel */}
      <section id="rules" className="px-6 py-10">
        <div className="label mb-3">{t('rules')}</div>
        <div className="no-scrollbar -mx-6 flex snap-x snap-mandatory gap-3 overflow-x-auto px-6 pb-2">
          {rules.map((r) => (
            <div key={r.n} className="card relative min-w-[78%] snap-center p-5">
              <div className="display text-5xl text-white/10">{r.n}</div>
              <h3 className="display mt-2 text-3xl text-gold">{r.h}</h3>
              <p className="mt-2 text-sm leading-relaxed text-zinc-400">{r.b}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Entry criteria */}
      <section className="px-6 pb-16">
        <div className="label mb-3">{t('entryCriteria')}</div>
        <ul className="card divide-y divide-white/5">
          {[
            tx('18+ and able to log in once or twice a day for 5 days', '18+ और 5 दिन रोज़ एक-दो बार लॉग इन कर सकें'),
            tx('One account per person · phone verification', 'प्रति व्यक्ति एक खाता · फ़ोन सत्यापन'),
            tx('Agree to fair-play: no outside help, no shared accounts', 'निष्पक्ष खेल: कोई बाहरी मदद नहीं, कोई साझा खाता नहीं'),
            tx('Two missed deadlines = automatic elimination', 'दो बार समय सीमा चूके = स्वतः बाहर'),
          ].map((c) => (
            <li key={c} className="flex items-start gap-3 p-4 text-sm text-zinc-300">
              <span className="mt-0.5 text-gold">◆</span>
              {c}
            </li>
          ))}
        </ul>
        <button className="btn-ghost mt-4 w-full" onClick={() => go('rules')}>
          {tx('Read the full rulebook', 'पूरी नियम पुस्तिका पढ़ें')}
        </button>
      </section>

      {/* Join flow */}
      <Portal>
      <AnimatePresence>
        {step !== null && (
          <motion.div className="fixed inset-0 z-50 flex items-end bg-black/80 backdrop-blur-md sm:items-center sm:justify-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.div initial={{ y: 60 }} animate={{ y: 0 }} exit={{ y: 60 }} transition={{ type: 'spring', damping: 26 }} className="w-full max-w-md rounded-t-3xl border border-white/10 bg-ink-700 p-6 sm:rounded-3xl">
              <div className="mb-5 flex items-center justify-between">
                <div className="flex gap-1.5">
                  {[0, 1, 2].map((i) => (
                    <span key={i} className={`h-1 w-8 rounded-full ${i <= step ? 'bg-gold' : 'bg-white/10'}`} />
                  ))}
                </div>
                <button className="text-zinc-500" onClick={() => setStep(null)} aria-label="Close">✕</button>
              </div>
              <AnimatePresence mode="wait">
                <motion.div key={step} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
                  {step === 0 && (
                    <div className="space-y-4">
                      <h3 className="display text-3xl">{tx('Your player name', 'आपका खिलाड़ी नाम')}</h3>
                      <input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="Tenzin" className="w-full rounded-xl border border-white/10 bg-black/40 px-4 py-3 text-lg outline-none focus:border-gold" />
                      <p className="text-xs text-zinc-500">{tx('Shown on every leaderboard. Choose carefully.', 'हर लीडरबोर्ड पर दिखेगा।')}</p>
                      <button className="btn-gold w-full" disabled={!name.trim()} onClick={() => setStep(1)}>{t('next')}</button>
                    </div>
                  )}
                  {step === 1 && (
                    <div className="space-y-4">
                      <h3 className="display text-3xl">{tx('Choose your sigil', 'अपना प्रतीक चुनें')}</h3>
                      <div className="flex justify-center py-2">
                        <div className="flex h-24 w-24 items-center justify-center rounded-full font-display text-4xl ring-2 ring-gold" style={{ background: `radial-gradient(circle at 30% 25%, hsl(${hue} 55% 42%), hsl(${hue} 60% 14%) 70%)` }}>
                          {(name || 'TE').slice(0, 2).toUpperCase()}
                        </div>
                      </div>
                      <div className="grid grid-cols-8 gap-2">
                        {[0, 25, 42, 100, 160, 200, 260, 330].map((h) => (
                          <button key={h} onClick={() => setHue(h)} className={`aspect-square rounded-full ${hue === h ? 'ring-2 ring-white' : ''}`} style={{ background: `hsl(${h} 55% 38%)` }} aria-label={`Colour ${h}`} />
                        ))}
                      </div>
                      <div className="flex gap-2">
                        <button className="btn-ghost flex-1" onClick={() => setStep(0)}>{t('back')}</button>
                        <button className="btn-gold flex-1" onClick={() => setStep(2)}>{t('next')}</button>
                      </div>
                    </div>
                  )}
                  {step === 2 && (
                    <div className="space-y-4">
                      <h3 className="display text-3xl">{tx('The oath', 'शपथ')}</h3>
                      <ul className="space-y-2 text-sm text-zinc-300">
                        <li>◆ {tx('I accept every result. There are no appeals and no votes.', 'मैं हर नतीजा स्वीकार करता/करती हूँ। कोई अपील नहीं।')}</li>
                        <li>◆ {tx('I play alone. Alliances talk — they never play for me.', 'मैं अकेले खेलूँगा/खेलूँगी।')}</li>
                        <li>◆ {tx('I understand the Ashylum can end my game.', 'मैं जानता/जानती हूँ कि ऐशाइलम मेरा खेल ख़त्म कर सकता है।')}</li>
                      </ul>
                      <label className="flex items-center gap-2 text-sm">
                        <input type="checkbox" className="accent-gold" checked={agree} onChange={(e) => setAgree(e.target.checked)} /> {tx('I agree to the rules and fair-play policy', 'मैं नियमों से सहमत हूँ')}
                      </label>
                      <HoldButton
                        label={tx('Hold to enter', 'प्रवेश के लिए दबाए रखें')}
                        disabled={!agree}
                        onComplete={() => {
                          setJoined(true);
                          setStep(null);
                          go('dashboard');
                        }}
                      />
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      </Portal>
    </div>
  );
}

function GridLines() {
  return (
    <svg className="absolute inset-0 h-full w-full opacity-[0.07]" preserveAspectRatio="none">
      <defs>
        <pattern id="g" width="40" height="40" patternUnits="userSpaceOnUse">
          <path d="M40 0H0V40" fill="none" stroke="#D4AF37" strokeWidth="0.5" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#g)" />
    </svg>
  );
}
