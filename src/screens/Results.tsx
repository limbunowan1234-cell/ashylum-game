import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useState, type ReactNode } from 'react';
import { Avatar, Delta, SectionTitle } from '../components/ui';
import { gameById, logs, pname, standings, startOfDay, YOU } from '../data/story';
import { useT } from '../i18n';
import { BASELINE } from '../sim/types';
import { useApp } from '../store';

export default function Results() {
  const { day, go } = useApp();
  const { t, tx, lang } = useT();
  const log = logs[day - 1];
  const final = day === 5;
  const sections = 6;
  const [shown, setShown] = useState(1);
  useEffect(() => setShown(1), [day]);
  const before = startOfDay(day).totals;
  const table = standings(log.totals, log.status);
  const n = log.main.length;
  const demoteFrom = final ? (log.qualifiers?.length ?? 4) + 1 : n - BASELINE.demote[day - 1] + 1;

  return (
    <div className="space-y-6">
      <div className="text-center">
        <div className="label">{t('day')} {day} · {t('results')}</div>
        <h1 className="display mt-1 text-5xl gold-foil">{final ? tx('The Final Night', 'अंतिम रात') : tx('The Reckoning', 'हिसाब की घड़ी')}</h1>
        <div className="mt-1 text-xs text-zinc-500">{lang === 'hi' ? gameById(log.mainGame).nameHi : gameById(log.mainGame).name} · {lang === 'hi' ? gameById(log.ashylumGame).nameHi : gameById(log.ashylumGame).name}</div>
      </div>

      {/* 1. Main ranking */}
      <Section show={shown >= 1} kicker={t('mainMatch')} title={tx('Main Match ranking', 'मुख्य मुकाबला रैंकिंग')}>
        <div className="card divide-y divide-white/5">
          {log.main.map((r, i) => {
            const isDemoted = final ? !log.qualifiers!.includes(r.id) : log.demoted.includes(r.id);
            return (
              <div key={r.id}>
                {i + 1 === demoteFrom && (
                  <div className="flex items-center gap-2 bg-blood/10 px-4 py-1 text-[10px] font-bold uppercase tracking-[0.25em] text-blood">
                    <span className="hairline-red flex-1" />{final ? tx('Qualification line', 'योग्यता रेखा') : t('demotionLine')}<span className="hairline-red flex-1" />
                  </div>
                )}
                <motion.div initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: (n - i) * 0.04 }} className={`flex items-center gap-3 px-4 py-2 ${r.id === YOU ? 'bg-volt/10' : ''}`}>
                  <div className={`display w-6 text-xl ${i === 0 ? 'text-gold' : isDemoted ? 'text-blood' : 'text-zinc-500'}`}>{r.rank}</div>
                  <Avatar id={r.id} size={28} ring={i === 0 ? 'gold' : undefined} />
                  <div className={`min-w-0 flex-1 truncate text-sm ${r.id === YOU ? 'font-bold text-volt' : ''}`}>
                    {pname(r.id)}
                    {i === 0 && !final && <span className="ml-2 text-[10px] font-bold uppercase tracking-widest text-gold">♛ {t('dayLeader')}</span>}
                    {r.marked && <span className="ml-2 text-[10px] font-bold uppercase tracking-widest text-gold">◆</span>}
                  </div>
                  <div className="w-14 text-right font-mono text-xs text-emerald-400">+{r.points.toFixed(1)}</div>
                </motion.div>
              </div>
            );
          })}
        </div>
        {log.markedChecks.length > 0 && (
          <div className="mt-2 space-y-1">
            {log.markedChecks.map((m) => (
              <div key={m.id} className={`rounded-lg px-3 py-2 text-xs ${m.survived ? 'bg-gold/10 text-gold' : 'bg-blood/10 text-blood'}`}>
                ◆ {pname(m.id)} {m.survived ? tx('was marked and survived · Redemption +10', 'चिह्नित था और बच गया · +10') : tx('was marked and fell below the Mark Line · back to the Ashylum', 'चिह्नित था और रेखा से नीचे · वापस ऐशाइलम')}
              </div>
            ))}
          </div>
        )}
      </Section>

      {/* 2. Demoted */}
      <Section show={shown >= 2} kicker={final ? tx('Into the Ashylum Final', 'ऐशाइलम फ़ाइनल में') : t('demoted')} title={final ? tx('Qualified · and falling', 'योग्य · और नीचे गिरे') : tx('Falling into the Ashylum', 'ऐशाइलम में गिरे')}>
        {final && (
          <div className="mb-3 grid grid-cols-4 gap-2">
            {log.qualifiers!.map((id) => (
              <div key={id} className="flex flex-col items-center gap-1 rounded-xl border border-gold/30 bg-gold/5 p-2">
                <Avatar id={id} size={40} ring="gold" />
                <div className="w-full truncate text-center text-[11px] font-semibold">{pname(id)}</div>
              </div>
            ))}
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          {log.demoted.map((id, i) => (
            <motion.div key={id} initial={{ opacity: 0, y: -16, rotate: -2 }} animate={{ opacity: 1, y: 0, rotate: 0 }} transition={{ delay: i * 0.15, type: 'spring' }} className="flex items-center gap-2 rounded-full border border-blood/40 bg-blood-deep/60 py-1 pl-1 pr-3">
              <Avatar id={id} size={26} ring="blood" />
              <span className="text-xs font-semibold">{pname(id)}</span>
            </motion.div>
          ))}
        </div>
      </Section>

      {/* 3. Ashylum */}
      <Section show={shown >= 3} kicker={t('ashylumMatch')} title={final ? tx('Ashylum Final', 'ऐशाइलम फ़ाइनल') : tx('Ashylum results', 'ऐशाइलम नतीजे')} dark>
        <div className="card-ash divide-y divide-blood-dark/20">
          {log.ashylum.map((r, i) => {
            const out = log.eliminated.includes(r.id);
            return (
              <motion.div key={r.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.06 }} className="flex items-center gap-3 px-4 py-2.5">
                <div className={`display w-6 text-xl ${i === 0 ? 'text-gold' : out ? 'text-blood' : 'text-zinc-500'}`}>{r.rank}</div>
                <Avatar id={r.id} size={28} dim={out} />
                <div className={`flex-1 truncate text-sm ${out ? 'text-zinc-500 line-through' : r.id === YOU ? 'font-bold text-volt' : ''}`}>{pname(r.id)}</div>
                {r.carry && <span className="text-[10px] uppercase tracking-wider text-zinc-600">{tx('carry', 'पिछला')}</span>}
                <div className="w-12 text-right font-mono text-xs text-emerald-400/80">+{r.points.toFixed(1)}</div>
              </motion.div>
            );
          })}
        </div>
      </Section>

      {/* 4. Promoted */}
      <Section show={shown >= 4} kicker={t('promoted')} title={final ? tx('The fifth seat', 'पाँचवीं सीट') : tx('Back from the dark', 'अंधेरे से वापसी')}>
        <div className="grid grid-cols-2 gap-3">
          <PromoCard id={log.ashylumWinner} label={final ? tx('Ashylum Final winner', 'ऐशाइलम फ़ाइनल विजेता') : tx('Ashylum winner', 'ऐशाइलम विजेता')} sub={final ? tx('Championship seat 5', 'चैंपियनशिप सीट 5') : tx('Returns unmarked', 'बिना चिह्न वापसी')} tone="volt" />
          {!final && <PromoCard id={log.dlPick} label={`${t('dayLeader')}: ${log.privilegeHolder !== null ? pname(log.privilegeHolder) : '—'}`} sub={log.dlPick !== null ? tx('Returns marked ◆', 'चिह्नित वापसी ◆') : tx('No eligible player · +15', 'कोई योग्य नहीं · +15')} tone="gold" onClick={() => go('leader')} />}
        </div>
      </Section>

      {/* 5. Eliminated */}
      <Section show={shown >= 5} kicker={t('eliminated')} title={tx('Leaving the game', 'खेल से विदा')} dark>
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
          {log.eliminated.map((id, i) => (
            <motion.div key={id} initial={{ opacity: 0, scale: 1.2 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.25 * i }} className="relative flex flex-col items-center gap-2 rounded-xl border border-blood-dark/40 bg-black/60 p-3">
              <Avatar id={id} size={48} dim />
              <div className="w-full truncate text-center text-xs text-zinc-400">{pname(id)}</div>
              <motion.div initial={{ scale: 3, opacity: 0, rotate: -25 }} animate={{ scale: 1, opacity: 1, rotate: -12 }} transition={{ delay: 0.25 * i + 0.3, type: 'spring', damping: 12 }} className="absolute top-6 rounded border-2 border-blood px-1.5 font-display text-sm tracking-widest text-blood">
                OUT
              </motion.div>
            </motion.div>
          ))}
        </div>
      </Section>

      {/* 6. Overall / Championship */}
      <Section show={shown >= 6} kicker={final ? t('champion') : t('overall')} title={final ? tx('The Championship', 'चैंपियनशिप') : tx('Updated leaderboard', 'नया लीडरबोर्ड')}>
        {final && log.championship ? (
          <div className="space-y-3">
            <motion.div initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 1 }} className="relative overflow-hidden rounded-2xl border border-gold/50 bg-gradient-to-b from-gold/20 to-ink-800 p-6 text-center shadow-gold">
              <div className="text-4xl">♛</div>
              <div className="mt-2 flex justify-center"><Avatar id={log.champion!} size={84} ring="gold" /></div>
              <div className="display mt-3 text-5xl gold-foil">{pname(log.champion!)}</div>
              <div className="label mt-1 text-gold/80">{tx('Champion of Season 01', 'सीज़न 01 चैंपियन')}</div>
            </motion.div>
            <div className="card divide-y divide-white/5">
              {log.championship.map((r) => (
                <div key={r.id} className={`flex items-center gap-3 px-4 py-2.5 ${r.id === YOU ? 'bg-volt/10' : ''}`}>
                  <div className={`display w-6 text-xl ${r.rank === 1 ? 'text-gold' : 'text-zinc-500'}`}>{r.rank}</div>
                  <Avatar id={r.id} size={28} />
                  <div className="flex-1 truncate text-sm">{pname(r.id)}</div>
                  {r.id === log.ashylumFinalWinner && <span className="chip border-blood/40 text-blood">{tx('via Ashylum', 'ऐशाइलम से')}</span>}
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="card divide-y divide-white/5">
            {table.map((r, i) => (
              <div key={r.id} className={`flex items-center gap-3 px-4 py-2 ${r.status === 'eliminated' ? 'opacity-40' : ''} ${r.id === YOU ? 'bg-volt/10' : ''}`}>
                <div className={`display w-6 text-xl ${i === 0 ? 'text-gold' : 'text-zinc-500'}`}>{r.status === 'eliminated' ? '—' : i + 1}</div>
                <Avatar id={r.id} size={26} dim={r.status === 'eliminated'} />
                <div className="flex-1 truncate text-sm">{pname(r.id)}</div>
                <span className={`text-[10px] font-bold uppercase tracking-wider ${r.status === 'ashylum' ? 'text-blood' : r.status === 'eliminated' ? 'text-zinc-600' : 'text-zinc-500'}`}>{r.status === 'main' ? '' : t(r.status === 'ashylum' ? 'ashylum' : 'eliminated')}</span>
                <div className="w-12 text-right font-mono text-xs"><Delta value={log.totals[r.id] - before[r.id]} /></div>
                <div className="w-12 text-right font-mono text-sm tabular-nums">{log.totals[r.id].toFixed(1)}</div>
              </div>
            ))}
          </div>
        )}
      </Section>

      {shown < sections && (
        <div className="sticky bottom-24 z-10 flex gap-2">
          <button className="btn-gold flex-1 uppercase tracking-[0.2em]" onClick={() => setShown((s) => s + 1)}>{tx('Reveal next', 'अगला खुलासा')}</button>
          <button className="btn-ghost" onClick={() => setShown(sections)}>{tx('All', 'सब')}</button>
        </div>
      )}
    </div>
  );
}

function Section({ show, kicker, title, children, dark }: { show: boolean; kicker: string; title: string; children: ReactNode; dark?: boolean }) {
  return (
    <AnimatePresence>
      {show && (
        <motion.section initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] as const }} className={dark ? 'rounded-3xl bg-gradient-to-b from-blood-deep/30 to-transparent p-1' : ''}>
          <SectionTitle kicker={kicker} title={title} />
          {children}
        </motion.section>
      )}
    </AnimatePresence>
  );
}

function PromoCard({ id, label, sub, tone, onClick }: { id: number | null; label: string; sub: string; tone: 'gold' | 'volt'; onClick?: () => void }) {
  return (
    <button onClick={onClick} className={`flex flex-col items-center gap-2 rounded-2xl border p-4 text-center ${tone === 'gold' ? 'border-gold/40 bg-gold/5' : 'border-volt/40 bg-volt/5'}`}>
      <div className="label">{label}</div>
      {id !== null ? <Avatar id={id} size={56} ring={tone} /> : <div className="h-14 w-14 rounded-full border border-dashed border-zinc-700" />}
      <div className="text-sm font-bold">{id !== null ? pname(id) : '—'}</div>
      <div className={`text-[11px] ${tone === 'gold' ? 'text-gold' : 'text-volt'}`}>{sub}</div>
    </button>
  );
}
