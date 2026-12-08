import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import type { Lang } from './i18n';
import { logs, players, YOU } from './data/story';

export type Screen = 'landing' | 'dashboard' | 'main' | 'ashylum' | 'results' | 'leader' | 'chat' | 'admin' | 'sim' | 'rules';

export type ChatMsg = {
  id: number;
  channel: string;
  from: number | 'host';
  text?: string;
  voice?: number;
  reactions: Record<string, number>;
  mine?: boolean;
  time: string;
};

export type Channel = { id: string; kind: 'lobby' | 'alliance' | 'dm' | 'game'; name: string; members?: number[]; locked?: boolean };

const ally = players[YOU].allianceId;
const allyIds = players.filter((p) => p.allianceId === ally && p.id !== YOU).map((p) => p.id);
const fallbackAllies = allyIds.length ? allyIds : [3, 7, 12];

export const CHANNELS: Channel[] = [
  { id: 'lobby', kind: 'lobby', name: 'Public Lobby' },
  { id: 'ally', kind: 'alliance', name: 'The Tea Room', members: [YOU, ...fallbackAllies] },
  { id: 'ally2', kind: 'alliance', name: 'North Stars', members: [YOU, 5, 16, 11] },
  { id: 'dm-9', kind: 'dm', name: players[9].name, members: [YOU, 9] },
  { id: 'dm-14', kind: 'dm', name: players[14].name, members: [YOU, 14] },
  { id: 'game', kind: 'game', name: 'Sealed Bid · Table B', members: [YOU, 2, 6, 19, 21] },
];

const seed: Omit<ChatMsg, 'id'>[] = [
  { channel: 'lobby', from: 'host', text: 'Day 1 begins. The Main Match is open until 17:00 IST. Good luck — you will need more than luck.', reactions: { '🔥': 14, '😈': 6 }, time: '06:00' },
  { channel: 'lobby', from: 2, text: 'Whoever bids 100 on lot 1 is buying a very expensive lesson.', reactions: { '😂': 9 }, time: '07:12' },
  { channel: 'lobby', from: 13, text: 'Bold of you to assume I read the rules.', reactions: { '💀': 11, '😂': 4 }, time: '07:15' },
  { channel: 'lobby', from: 20, voice: 14, reactions: { '👀': 3 }, time: '08:02' },
  { channel: 'lobby', from: 7, text: 'Day Leader picks are going to get personal. Remember who saved you.', reactions: { '🤝': 7 }, time: '09:40' },
  { channel: 'ally', from: fallbackAllies[0], text: 'Plan for Lonely Number: we spread across 24–28, nobody doubles up.', reactions: { '👍': 3 }, time: '06:30' },
  { channel: 'ally', from: fallbackAllies[1] ?? 3, text: "I'll take 27. Tenzin, you take 25?", reactions: {}, time: '06:34' },
  { channel: 'ally', from: YOU, text: "25 it is. If one of us leads today, we pull the others back out of the Ashylum.", reactions: { '🔒': 2 }, mine: true, time: '06:41' },
  { channel: 'ally', from: fallbackAllies[0], voice: 22, reactions: { '❤️': 2 }, time: '07:05' },
  { channel: 'ally2', from: 5, text: 'Different alliance, same goal: nobody here promotes Omar.', reactions: { '🤐': 2 }, time: '10:12' },
  { channel: 'dm-9', from: 9, text: 'Off the record — I know who is bluffing on lot 3.', reactions: {}, time: '11:20' },
  { channel: 'dm-9', from: YOU, text: 'And what does that information cost?', reactions: {}, mine: true, time: '11:22' },
  { channel: 'dm-9', from: 9, text: 'Your Day Leader pick. If you ever get one.', reactions: { '😳': 1 }, time: '11:23' },
  { channel: 'dm-14', from: 14, voice: 8, reactions: {}, time: '12:01' },
  { channel: 'game', from: 'host', text: 'Table B: this chat closes when bids lock. Negotiate wisely.', reactions: {}, time: '06:00' },
  { channel: 'game', from: 19, text: 'Split proposal: I take lots 1 and 2, you three fight over 4.', reactions: { '🙄': 3 }, time: '09:10' },
  { channel: 'game', from: 6, text: 'Counter: you take nothing and we all sleep well.', reactions: { '😂': 4 }, time: '09:12' },
];

type Ctx = {
  lang: Lang;
  setLang: (l: Lang) => void;
  screen: Screen;
  go: (s: Screen) => void;
  day: number;
  setDay: (d: number) => void;
  quiet: boolean;
  setQuiet: (q: boolean) => void;
  joined: boolean;
  setJoined: (j: boolean) => void;
  messages: ChatMsg[];
  send: (channel: string, msg: Partial<ChatMsg>) => void;
  react: (id: number, emoji: string) => void;
  deadline: number;
  /** Day Leader picks the player made in the prototype, by day (overrides the scripted pick for display). */
  leaderPicks: Record<number, number>;
  setLeaderPick: (day: number, id: number) => void;
  clearLeaderPick: (day: number) => void;
  paused: boolean;
  setPaused: (p: boolean) => void;
};

const AppCtx = createContext<Ctx>(null as unknown as Ctx);
export const useApp = () => useContext(AppCtx);

export function AppProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>('en');
  const [screen, setScreen] = useState<Screen>('landing');
  const [day, setDay] = useState(2);
  const [quiet, setQuiet] = useState(false);
  const [joined, setJoined] = useState(false);
  const [paused, setPaused] = useState(false);
  const [messages, setMessages] = useState<ChatMsg[]>(() => seed.map((m, i) => ({ ...m, id: i })));
  const [leaderPicks, setLeaderPicks] = useState<Record<number, number>>({});
  const deadline = useMemo(() => Date.now() + (4 * 3600 + 12 * 60 + 33) * 1000, []);

  const value: Ctx = {
    lang,
    setLang,
    screen,
    go: (s) => {
      setScreen(s);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    day,
    setDay,
    quiet,
    setQuiet,
    joined,
    setJoined,
    messages,
    send: (channel, msg) =>
      setMessages((ms) => [
        ...ms,
        {
          id: ms.length + 1000,
          channel,
          from: YOU,
          reactions: {},
          mine: true,
          time: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false }),
          ...msg,
        },
      ]),
    react: (id, emoji) =>
      setMessages((ms) => ms.map((m) => (m.id === id ? { ...m, reactions: { ...m.reactions, [emoji]: (m.reactions[emoji] ?? 0) + 1 } } : m))),
    deadline,
    leaderPicks,
    setLeaderPick: (d, id) => setLeaderPicks((p) => ({ ...p, [d]: id })),
    clearLeaderPick: (d) =>
      setLeaderPicks((p) => {
        const n = { ...p };
        delete n[d];
        return n;
      }),
    paused,
    setPaused,
  };
  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>;
}

export const dayLog = (day: number) => logs[day - 1];
