import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Avatar } from '../components/ui';
import { pname, YOU } from '../data/story';
import { useT } from '../i18n';
import { CHANNELS, useApp, type Channel, type ChatMsg } from '../store';

const EMOJI = ['🔥', '😈', '😂', '💀', '👀', '🤝', '❤️', '😳', '🙄', '🔒', '👍', '🤐'];
type Tab = Channel['kind'];

export default function Chat() {
  const { messages, send, react, quiet } = useApp();
  const { t, tx } = useT();
  const [tab, setTab] = useState<Tab>('lobby');
  const inTab = CHANNELS.filter((c) => c.kind === tab);
  const [channelId, setChannelId] = useState('lobby');
  const channel = CHANNELS.find((c) => c.id === channelId)!;
  const [text, setText] = useState('');
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [recording, setRecording] = useState<number | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const locked = quiet && channel.kind === 'lobby';
  const msgs = useMemo(() => messages.filter((m) => m.channel === channelId), [messages, channelId]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' });
  }, [msgs.length, channelId]);

  const tabs: { k: Tab; label: string }[] = [
    { k: 'lobby', label: t('lobby') },
    { k: 'alliance', label: t('alliances') },
    { k: 'dm', label: t('direct') },
    { k: 'game', label: t('gameGroups') },
  ];

  const submit = () => {
    if (!text.trim() || locked) return;
    send(channelId, { text: text.trim() });
    setText('');
  };

  return (
    <div className="flex h-[calc(100vh-9.5rem)] flex-col">
      {/* Tabs */}
      <div className="grid grid-cols-4 gap-1 rounded-xl bg-black/40 p-1">
        {tabs.map((tb) => (
          <button
            key={tb.k}
            onClick={() => {
              setTab(tb.k);
              setChannelId(CHANNELS.find((c) => c.kind === tb.k)!.id);
            }}
            className={`relative rounded-lg py-2 text-[11px] font-semibold uppercase tracking-wider ${tab === tb.k ? 'text-ink' : 'text-zinc-400'}`}
          >
            {tab === tb.k && <motion.span layoutId="tab" className="absolute inset-0 rounded-lg bg-gold" />}
            <span className="relative">{tb.label}</span>
          </button>
        ))}
      </div>
      {inTab.length > 1 && (
        <div className="no-scrollbar mt-2 flex gap-2 overflow-x-auto">
          {inTab.map((c) => (
            <button key={c.id} onClick={() => setChannelId(c.id)} className={`chip shrink-0 ${c.id === channelId ? 'border-gold/50 bg-gold/10 text-gold' : 'border-white/10 text-zinc-400'}`}>
              {c.kind === 'dm' && c.members && <Avatar id={c.members[1]} size={16} />}
              {c.name}
            </button>
          ))}
        </div>
      )}

      {/* Channel header */}
      <div className="mt-3 flex items-center justify-between border-b border-white/5 pb-2">
        <div>
          <div className="font-semibold">{channel.kind === 'dm' ? channel.name : `# ${channel.name}`}</div>
          <div className="text-[11px] text-zinc-500">
            {channel.kind === 'lobby' ? tx('All 24 players · host', 'सभी 24 खिलाड़ी · होस्ट') : channel.kind === 'game' ? tx('Closes when bids lock', 'बोली लॉक होने पर बंद') : channel.kind === 'alliance' ? tx(`${channel.members?.length} members · private`, `${channel.members?.length} सदस्य · निजी`) : tx('Direct message', 'निजी संदेश')}
          </div>
        </div>
        {channel.members && (
          <div className="flex -space-x-2">
            {channel.members.slice(0, 5).map((id) => (
              <Avatar key={id} id={id} size={24} />
            ))}
          </div>
        )}
      </div>

      {/* Messages */}
      <div ref={listRef} className="no-scrollbar flex-1 space-y-3 overflow-y-auto py-3">
        {msgs.map((m) => (
          <Bubble key={m.id} m={m} onReact={(e) => react(m.id, e)} />
        ))}
      </div>

      {/* Composer */}
      <AnimatePresence>
        {locked && (
          <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 20, opacity: 0 }} className="mb-2 flex items-center gap-2 rounded-xl border border-volt/30 bg-volt/10 px-3 py-2 text-xs text-volt">
            <span>🔒</span>
            <div>
              <b className="uppercase tracking-widest">{t('quietPeriod')}</b> · {t('quietSub')}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {emojiOpen && (
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }} className="mb-2 grid grid-cols-6 gap-1 rounded-xl border border-white/10 bg-ink-700 p-2">
            {EMOJI.map((e) => (
              <button key={e} className="rounded-lg py-1.5 text-2xl hover:bg-white/5" onClick={() => setText((x) => x + e)}>
                {e}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
      <div className={`flex items-center gap-2 rounded-2xl border bg-ink-700 p-1.5 ${locked ? 'border-white/5 opacity-50' : 'border-white/10'}`}>
        <button disabled={locked} onClick={() => setEmojiOpen((o) => !o)} className="h-10 w-10 rounded-xl text-xl hover:bg-white/5" aria-label="Emoji">
          ☺
        </button>
        {recording !== null ? (
          <div className="flex flex-1 items-center gap-2 text-sm text-blood">
            <span className="h-2 w-2 animate-pulse rounded-full bg-blood" /> {tx('Recording…', 'रिकॉर्डिंग…')} <Waveform playing />
          </div>
        ) : (
          <input
            disabled={locked}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && submit()}
            placeholder={locked ? t('quietPeriod') : t('typeMessage')}
            className="min-w-0 flex-1 bg-transparent px-1 text-sm outline-none placeholder:text-zinc-600"
          />
        )}
        {text ? (
          <button onClick={submit} className="h-10 rounded-xl bg-gold px-4 text-sm font-bold text-ink">
            {t('send')}
          </button>
        ) : (
          <button
            disabled={locked}
            onPointerDown={() => setRecording(Date.now())}
            onPointerUp={() => {
              if (recording) send(channelId, { voice: Math.max(1, Math.round((Date.now() - recording) / 1000)) });
              setRecording(null);
            }}
            onPointerLeave={() => setRecording(null)}
            className={`h-10 w-10 rounded-xl text-lg ${recording ? 'bg-blood text-white' : 'hover:bg-white/5'}`}
            aria-label={tx('Hold to record a voice note', 'वॉयस नोट के लिए दबाए रखें')}
          >
            🎙
          </button>
        )}
      </div>
      <div className="mt-1 text-center text-[10px] text-zinc-600">{tx('Hold 🎙 to record a voice note (placeholder)', '🎙 दबाए रखें: वॉयस नोट')}</div>
    </div>
  );
}

function Bubble({ m, onReact }: { m: ChatMsg; onReact: (e: string) => void }) {
  const [picker, setPicker] = useState(false);
  const host = m.from === 'host';
  const mine = m.mine;
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className={`flex gap-2 ${mine ? 'flex-row-reverse' : ''}`}>
      {host ? (
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gold font-display text-sm text-ink">H</div>
      ) : (
        <Avatar id={m.from as number} size={32} />
      )}
      <div className={`max-w-[78%] ${mine ? 'items-end' : ''} flex flex-col`}>
        <div className={`mb-0.5 flex gap-2 text-[10px] ${mine ? 'flex-row-reverse' : ''}`}>
          <span className={host ? 'font-bold uppercase tracking-widest text-gold' : 'font-semibold text-zinc-400'}>{host ? 'Host' : m.from === YOU ? 'You' : pname(m.from as number)}</span>
          <span className="text-zinc-600">{m.time}</span>
        </div>
        <button
          onClick={() => setPicker((p) => !p)}
          onContextMenu={(e) => {
            e.preventDefault();
            setPicker(true);
          }}
          className={`rounded-2xl px-3.5 py-2.5 text-left text-sm leading-snug ${host ? 'border border-gold/30 bg-gold/10 text-zinc-100' : mine ? 'rounded-tr-sm bg-volt/90 text-white' : 'rounded-tl-sm bg-ink-600 text-zinc-200'}`}
        >
          {m.voice ? <VoiceNote seconds={m.voice} /> : m.text}
        </button>
        {Object.keys(m.reactions).length > 0 && (
          <div className={`mt-1 flex flex-wrap gap-1 ${mine ? 'justify-end' : ''}`}>
            {Object.entries(m.reactions).map(([e, n]) => (
              <button key={e} onClick={() => onReact(e)} className="rounded-full border border-white/10 bg-black/40 px-1.5 py-0.5 text-[11px]">
                {e} <span className="text-zinc-400">{n}</span>
              </button>
            ))}
          </div>
        )}
        <AnimatePresence>
          {picker && (
            <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} className="mt-1 flex gap-1 rounded-full border border-white/10 bg-ink-700 px-2 py-1">
              {EMOJI.slice(0, 7).map((e) => (
                <button
                  key={e}
                  className="text-lg transition hover:scale-125"
                  onClick={() => {
                    onReact(e);
                    setPicker(false);
                  }}
                >
                  {e}
                </button>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}

function VoiceNote({ seconds }: { seconds: number }) {
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    if (!playing) return;
    const tm = setTimeout(() => setPlaying(false), Math.min(seconds, 6) * 1000);
    return () => clearTimeout(tm);
  }, [playing, seconds]);
  return (
    <span className="flex items-center gap-2" onClick={(e) => { e.stopPropagation(); setPlaying((p) => !p); }}>
      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/15 text-xs">{playing ? '❚❚' : '▶'}</span>
      <Waveform playing={playing} />
      <span className="font-mono text-[11px] opacity-70">0:{String(seconds).padStart(2, '0')}</span>
    </span>
  );
}

function Waveform({ playing }: { playing?: boolean }) {
  const bars = useMemo(() => Array.from({ length: 18 }, () => 0.25 + Math.random() * 0.75), []);
  return (
    <span className="flex h-6 items-center gap-[2px]">
      {bars.map((h, i) => (
        <motion.span key={i} className="w-[3px] rounded-full bg-current opacity-70" animate={playing ? { height: [`${h * 24}px`, `${(1 - h) * 20 + 4}px`, `${h * 24}px`] } : { height: `${h * 20}px` }} transition={playing ? { repeat: Infinity, duration: 0.6, delay: i * 0.03 } : {}} />
      ))}
    </span>
  );
}
