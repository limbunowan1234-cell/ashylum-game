import { SectionTitle } from '../components/ui';
import { useT } from '../i18n';
import { BASELINE } from '../sim/types';

export default function Rules() {
  const { tx } = useT();
  const sched = [24, 20, 17, 14, 11];
  return (
    <div className="space-y-6">
      <SectionTitle kicker={tx('Rulebook', 'नियम पुस्तिका')} title={tx('How Ashylum works', 'ऐशाइलम कैसे चलता है')} />
      <div className="card p-4 text-sm leading-relaxed text-zinc-300">
        <div className="label mb-2">{tx('Each day (IST)', 'हर दिन (IST)')}</div>
        <ol className="space-y-1.5">
          <li><b className="text-volt">06:00–17:00</b> Main Match — play any time, one final submission</li>
          <li><b className="text-volt">17:00–18:00</b> Quiet period — public lobby muted</li>
          <li><b className="text-volt">18:00</b> Main results · bottom group demoted</li>
          <li><b className="text-blood">18:00–22:00</b> Ashylum Match</li>
          <li><b className="text-blood">22:30</b> Ashylum results · winner promoted · lowest eliminated</li>
          <li><b className="text-gold">22:30–23:00</b> Day Leader promotes one Ashylum survivor</li>
        </ol>
      </div>
      <div className="card overflow-hidden">
        <div className="label p-4 pb-2">{tx('Elimination schedule', 'बाहर होने का क्रम')}</div>
        <table className="w-full text-sm">
          <thead className="text-[10px] uppercase tracking-wider text-zinc-500">
            <tr><th className="p-2 text-left">Day</th><th className="p-2">Main</th><th className="p-2">Demoted</th><th className="p-2">Eliminated</th></tr>
          </thead>
          <tbody className="divide-y divide-white/5 text-center font-mono">
            {[0, 1, 2, 3].map((i) => (
              <tr key={i}><td className="p-2 text-left font-display text-lg">{i + 1}</td><td className="p-2">{sched[i]}</td><td className="p-2 text-blood">{BASELINE.demote[i]}</td><td className="p-2">{BASELINE.eliminate[i]}</td></tr>
            ))}
            <tr><td className="p-2 text-left font-display text-lg text-gold">5</td><td className="p-2">11</td><td className="p-2" colSpan={2}>Top 4 → Championship · Ashylum Final winner → seat 5</td></tr>
          </tbody>
        </table>
      </div>
      <div className="card p-4 text-sm leading-relaxed text-zinc-300">
        <div className="label mb-2">{tx('Points', 'अंक')}</div>
        <ul className="space-y-1.5">
          <li>Main placement: 100 → 0 by rank, scaled to the pool size</li>
          <li>Day multipliers ×1.0 · 1.0 · 1.2 · 1.2 · 1.5</li>
          <li>Ashylum placement: 40 → 0</li>
          <li>Day Leader +10 · Redemption (marked & survived) +10 · No-show −20</li>
          <li>Day 5 qualification = Day 5 Main points + 50% of total</li>
        </ul>
      </div>
      <div className="card border-gold/20 p-4 text-sm leading-relaxed text-zinc-300">
        <div className="label mb-2 text-gold">{tx('Day Leader privilege', 'दिन के नेता का विशेषाधिकार')}</div>
        <ul className="space-y-1.5">
          <li>◆ Must promote exactly one Ashylum survivor (not the winner, not eliminated)</li>
          <li>◆ Cannot promote themselves or the player promoted the day before</li>
          <li>◆ The promoted player is <b className="text-gold">marked</b>: finish in the bottom half tomorrow and they go straight back</li>
          <li>◆ No pick within 30 minutes → top eligible survivor auto-promoted · No eligible player → +15 points</li>
          <li>◆ Disabled on Day 5</li>
        </ul>
      </div>
    </div>
  );
}
