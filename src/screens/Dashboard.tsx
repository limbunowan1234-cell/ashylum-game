import { motion } from 'framer-motion';
import { Avatar, Countdown, Delta, NumberRoll, SectionTitle, Stagger, staggerItem, StatusChip } from '../components/ui';
import { gameById, isMarkedOn, logs, pname, standings, startOfDay, YOU } from '../data/story';
import { useT } from '../i18n';
import { useApp } from '../store';

export default function Dashboard() {
  const { day, deadline, go, messages } = useApp();
  const { t, tx, lang } = useT();
  const { status, totals } = startOfDay(day);
  const you = status[YOU];
  const marked = isMarkedOn(day, YOU);
  const table = standings(totals, status);
  const myRank = table.findIndex((r) => r.id === YOU) + 1;
  const prevTotals = day >= 3 ? logs[day - 3].totals : null;
  const delta = prevTotals ? totals[YOU] - prevTotals[YOU] : totals[YOU];
  const log = logs[day - 1];
  const game = gameById(log.mainGame);
  const inAsh = you === 'ashylum';
  const prev = logs[day - 2];
  const alive = Object.values(status).filter((s) => s !== 'eliminated').length;

  const perks: { tone: 'gold' | 'blood' | 'volt'; title: string; body: string }[] = [];
  if (marked) perks.push({ tone: 'gold', title: tx('Marked', 'चिह्नित'), body: tx('You were promoted by the Day Leader. Finish in the bottom half today and you return to the Ashylum.', 'आज निचले आधे में रहे तो ऐशाइलम लौटेंगे।') });
  if (prev && prev.ashylumWinner === YOU) perks.push({ tone: 'volt', title: tx('Insight token', 'इनसाइट टोकन'), body: tx('Ashylum winner: you saw today’s game type one hour early.', 'आपने आज का खेल एक घंटा पहले देखा।') });
  if (prev && prev.dayLeader === YOU) perks.push({ tone: 'gold', title: tx('Yesterday’s Day Leader', 'कल के नेता'), body: tx('+10 points. Your pick is watching you.', '+10 अंक। आपका चुना खिलाड़ी आपको देख रहा है।') });
  if (inAsh) perks.push({ tone: 'blood', title: tx('Ashylum carry-over', 'ऐशाइलम में'), body: tx('You sit out today’s Main Match. Survive tonight’s Ashylum Match.', 'आज आप मुख्य मुकाबला नहीं खेलेंगे।') });

  return (
    <Stagger className="space-y-5">
      {/* Day header */}
      <motion.section variants={staggerItem} className="card relative overflow-hidden p-5">
        <div className="absolute -right-6 -top-10 font-display text-[10rem] leading-none text-white/[0.03]">{day}</div>
        <div className="flex items-center justify-between">
          <div className="label">{t('day')} {day} {t('of')} 5 · {alive} {tx('alive', 'जीवित')}</div>
          <span className="chip border-volt/40 bg-volt/10 text-volt"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-volt" /> Live</span>
        </div>
        <div className="mt-3 flex items-end justify-between gap-4">
          <div>
            <div className="text-xs text-zinc-500">{day === 5 ? tx('Final day · Main Match', 'अंतिम दिन · मुख्य मुकाबला') : t('mainMatch')}</div>
            <div className="display text-3xl text-zinc-100">{lang === 'hi' ? game.nameHi : game.name}</div>
          </div>
          <div className="text-right">
            <div className="label mb-1">{t('closesIn')}</div>
            <Countdown target={deadline} size="sm" />
          </div>
        </div>
        <div className="mt-4 flex gap-1">
          {[1, 2, 3, 4, 5].map((d) => (
            <div key={d} className={`h-1 flex-1 rounded-full ${d < day ? 'bg-gold/60' : d === day ? 'bg-gold' : 'bg-white/10'}`} />
          ))}
        </div>
      </motion.section>

      {/* You */}
      <motion.section variants={staggerItem} className={`relative overflow-hidden rounded-2xl border p-5 ${inAsh ? 'border-blood/40 bg-gradient-to-br from-blood-deep/60 to-black' : marked ? 'border-gold/40 bg-gradient-to-br from-gold/10 to-ink-700' : 'border-white/[0.06] bg-ink-700/80'}`}>
        <div className="flex items-center gap-4">
          <Avatar id={YOU} size={56} ring={inAsh ? 'blood' : marked ? 'gold' : 'volt'} />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <div className="truncate text-lg font-bold">{pname(YOU)}</div>
            </div>
            <div className="mt-1 flex flex-wrap gap-1.5">
              <StatusChip status={you} />
              {marked && <StatusChip status="main" marked />}
            </div>
          </div>
        </div>
        <div className="mt-5 grid grid-cols-3 gap-3 text-center">
          <div>
            <div className="label">{t('rank')}</div>
            <div className="display mt-1 text-5xl">
              <span className="text-zinc-500 text-2xl">#</span>
              <NumberRoll value={myRank} />
            </div>
          </div>
          <div>
            <div className="label">{t('totalPoints')}</div>
            <div className="display mt-1 text-5xl text-gold">
              <NumberRoll value={totals[YOU]} decimals={1} />
            </div>
          </div>
          <div>
            <div className="label">{tx('Yesterday', 'कल')}</div>
            <div className="display mt-1 text-4xl">{day === 1 ? <span className="text-zinc-600">—</span> : <Delta value={delta} />}</div>
          </div>
        </div>
      </motion.section>

      {/* Match status */}
      <motion.section variants={staggerItem} className="grid grid-cols-2 gap-3">
        <button onClick={() => go('main')} disabled={inAsh} className="card p-4 text-left transition hover:border-volt/40 disabled:opacity-50">
          <div className="label">{t('mainMatch')}</div>
          <div className={`mt-2 font-semibold ${inAsh ? 'text-zinc-500' : 'text-volt'}`}>{inAsh ? tx('Locked out', 'बाहर') : tx('Not submitted', 'जमा नहीं')}</div>
          <div className="mt-1 text-xs text-zinc-500">{inAsh ? tx('You are in the Ashylum', 'आप ऐशाइलम में हैं') : tx('Tap to play →', 'खेलने के लिए टैप करें →')}</div>
        </button>
        <button onClick={() => go('ashylum')} className={`rounded-2xl border p-4 text-left transition ${inAsh ? 'border-blood/50 bg-blood-deep/50 hover:border-blood' : 'border-white/[0.06] bg-ink-700/80'}`}>
          <div className="label">{t('ashylumMatch')}</div>
          <div className={`mt-2 font-semibold ${inAsh ? 'text-blood' : 'text-zinc-300'}`}>{inAsh ? tx('Tonight 18:00', 'आज रात 18:00') : tx('Not at risk yet', 'अभी ख़तरा नहीं')}</div>
          <div className="mt-1 text-xs text-zinc-500">{inAsh ? tx('Win to return →', 'जीतें और लौटें →') : tx('Bottom group falls at 18:00', '18:00 पर नीचे वाले गिरेंगे')}</div>
        </button>
      </motion.section>

      {/* Perks */}
      <motion.section variants={staggerItem}>
        <SectionTitle kicker={t('advantages')} title={tx('Your conditions', 'आपकी स्थिति')} />
        {perks.length === 0 ? (
          <div className="card p-4 text-sm text-zinc-500">{t('none')}</div>
        ) : (
          <div className="space-y-2">
            {perks.map((p) => (
              <div key={p.title} className={`rounded-xl border p-3 ${p.tone === 'gold' ? 'border-gold/30 bg-gold/5' : p.tone === 'blood' ? 'border-blood/30 bg-blood/5' : 'border-volt/30 bg-volt/5'}`}>
                <div className={`text-sm font-bold ${p.tone === 'gold' ? 'text-gold' : p.tone === 'blood' ? 'text-blood' : 'text-volt'}`}>{p.title}</div>
                <div className="mt-0.5 text-xs text-zinc-400">{p.body}</div>
              </div>
            ))}
          </div>
        )}
      </motion.section>

      {/* Leaderboard preview */}
      <motion.section variants={staggerItem}>
        <SectionTitle kicker={t('overall')} title={t('leaderboard')} right={<button className="text-xs text-gold" onClick={() => go('results')}>{tx('Full results →', 'पूरे नतीजे →')}</button>} />
        <div className="card divide-y divide-white/5">
          {table.slice(0, 5).map((r, i) => (
            <LbRow key={r.id} rank={i + 1} id={r.id} total={r.total} />
          ))}
          {myRank > 5 && (
            <>
              <div className="py-1 text-center text-xs text-zinc-600">···</div>
              <LbRow rank={myRank} id={YOU} total={totals[YOU]} />
            </>
          )}
        </div>
      </motion.section>

      <motion.button variants={staggerItem} onClick={() => go('chat')} className="card flex w-full items-center justify-between p-4">
        <div className="text-left">
          <div className="label">{t('chat')}</div>
          <div className="mt-1 text-sm text-zinc-300">{tx('Lobby, alliances & DMs', 'लॉबी, गठबंधन और निजी')}</div>
        </div>
        <span className="chip border-blood/40 bg-blood/15 text-blood">{messages.length} new</span>
      </motion.button>
    </Stagger>
  );
}

function LbRow({ rank, id, total }: { rank: number; id: number; total: number }) {
  const me = id === YOU;
  return (
    <div className={`flex items-center gap-3 px-4 py-3 ${me ? 'bg-volt/[0.07]' : ''}`}>
      <div className={`display w-7 text-2xl ${rank === 1 ? 'text-gold' : 'text-zinc-500'}`}>{rank}</div>
      <Avatar id={id} size={32} ring={rank === 1 ? 'gold' : undefined} />
      <div className={`flex-1 truncate text-sm font-semibold ${me ? 'text-volt' : ''}`}>{pname(id)}</div>
      <div className="font-mono text-sm tabular-nums text-zinc-300">{total.toFixed(1)}</div>
    </div>
  );
}
