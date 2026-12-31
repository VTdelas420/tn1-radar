import type { Wear } from '../utils/caseMarks';

/**
 * How long this person listened to each of their CDs, which wears its case (caseMarks.ts draws it).
 * Only on this phone: the privacy page promises that the app does not follow what people do, so it
 * never goes to the database. It is never shown as a number either.
 */
interface Kept extends Wear {
  /** The last day it was turned over, and how many times on that day */
  day: string;
  turns: number;
}
const KEY = 'tn1-marcas';
/** Turning it over wears it a little too: a disc with no player also ages. Doing it on purpose hardly helps */
const TURN_HOURS = 1 / 60;
const TURNS_A_DAY = 10;

function read(): Record<string, Kept> {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}') as Record<string, Kept>;
  } catch {
    return {};
  }
}

function change(discId: string, by: (kept: Kept) => Partial<Kept>): void {
  const all = read();
  const kept = all[discId] ?? { seed: Math.floor(Math.random() * 2 ** 32), hours: 0, day: '', turns: 0 };
  all[discId] = { ...kept, ...by(kept) };
  try {
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    /* private window: the case stays new */
  }
}

export const listened = (discId: string, seconds: number) => change(discId, ({ hours }) => ({ hours: hours + seconds / 3600 }));

export const turned = (discId: string) =>
  change(discId, ({ hours, day, turns }) => {
    const today = new Date().toDateString();
    const before = day === today ? turns : 0;
    return before >= TURNS_A_DAY ? {} : { hours: hours + TURN_HOURS, day: today, turns: before + 1 };
  });

/** Only on this computer: /meus-discos?horas=10,100,300,1000 shows the discs after those hours, in order; &sorte=2 gives them other pasts */
const tried = import.meta.env.DEV ? (new URLSearchParams(location.search).get('horas') ?? '').split(',').filter(Boolean).map(Number) : [];
const luck = import.meta.env.DEV ? Number(new URLSearchParams(location.search).get('sorte')) : 0;
const order: string[] = [];

export function wearOf(discId: string): Wear | undefined {
  if (tried.length === 0) return read()[discId];
  if (!order.includes(discId)) order.push(discId);
  const at = order.indexOf(discId);
  return { seed: Math.imul(4021 + at * 977 + luck * 7919, 0x9e3779b1) >>> 0, hours: tried[at % tried.length] };
}
