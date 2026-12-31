import React, { useEffect, useRef, useState } from 'react';
import { CalendarPlus, Disc3, Package, QrCode, ReceiptText, UserPlus } from 'lucide-react';
import { moveIcon } from '../utils/moveIcon';
import { InPlace } from './BoxParts';
import { GlassBar, type GlassItem } from './GlassBar';

export interface Topic<K extends string> {
  id: K;
  word: string;
  label: string;
  Icon: typeof Disc3;
}
export type LaunchKind = 'disc' | 'profile' | 'event';
export type SaleKind = 'orders' | 'stock' | 'codes';

export const LAUNCH_KINDS: Topic<LaunchKind>[] = [
  { id: 'disc', word: 'Disco', label: 'Lançar um disco', Icon: Disc3 },
  { id: 'profile', word: 'Perfil', label: 'Lançar um perfil', Icon: UserPlus },
  { id: 'event', word: 'Evento', label: 'Lançar um evento', Icon: CalendarPlus },
];
export const SALE_KINDS: Topic<SaleKind>[] = [
  { id: 'orders', word: 'Pedidos', label: 'Pedidos', Icon: ReceiptText },
  { id: 'stock', word: 'Estoque', label: 'Estoque', Icon: Package },
  { id: 'codes', word: 'Códigos', label: 'Códigos dos CDs', Icon: QrCode },
];
/** How long the glass takes to get over the next word */
const GLASS_MS = 150;
const SIZE = { side: 5, bar: 56, lens: 46, magnify: 1 };

interface TopicBoxProps<K extends string> {
  topics: Topic<K>[];
  current: K;
  onPick: (id: K) => void;
  inside: Record<K, React.ReactNode>;
  /** What the topics are, for who does not see them */
  label: string;
  /** Without its bar, when the topics are already right above it */
  noBar?: boolean;
}

/** Things of one kind in one place, changed as Artists and Events are on the map: what the team puts out (disc, profile, event) and what it sells (orders, stock, CD codes). */
export function TopicBox<K extends string>({ topics, current: kind, onPick, inside, label: name, noBar }: TopicBoxProps<K>) {
  // What was opened stays, hidden: going to look at another does not erase what was typed
  const [seen, setSeen] = useState<K[]>([kind]);
  useEffect(() => {
    setSeen((all) => (all.includes(kind) ? all : [...all, kind]));
  }, [kind]);
  // An icon moves when the glass gets over it, and only then
  const bar = useRef<HTMLDivElement>(null);
  const under = useRef(kind);
  useEffect(() => {
    if (under.current === kind) return;
    under.current = kind;
    const timer = window.setTimeout(() => {
      // Twice: on the bar and under its glass
      bar.current?.querySelectorAll<HTMLElement>(`[data-icon='${kind}'] .launch-kind`).forEach(moveIcon);
    }, GLASS_MS);
    return () => window.clearTimeout(timer);
  }, [kind]);
  const items: GlassItem<K>[] = topics.map(({ id, word, label, Icon }) => ({
    id,
    label,
    drawn: (
      <span className="launch-kind flex items-center gap-1.5 text-sm sm:text-[15px]">
        <Icon className="w-4 h-4 sm:w-5 sm:h-5" strokeWidth={2} />
        {word}
      </span>
    ),
  }));
  return (
    <>
      {!noBar && <div ref={bar}>
        <GlassBar items={items} current={kind} onPick={onPick} className="glass-words mb-5" label={name} size={SIZE} />
      </div>}
      {seen.map((id) => (
        <div key={id} hidden={id !== kind}>
          <InPlace>{inside[id]}</InPlace>
        </div>
      ))}
    </>
  );
}
