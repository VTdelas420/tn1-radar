import { useSyncExternalStore } from 'react';
import type { DiscOpening, MusicProject } from '../types/music';
import { firstOpening } from '../utils/openSongs';
import { cloudHasOpening, cloudListOpenings, cloudSaveOpening } from './discOpeningsCloud';
import { db, isDemoMode } from './firebase';

/** What an artist chose to leave open on a disc */
export interface SavedOpening extends DiscOpening {
  projectId: string;
  artistName: string;
  updatedAt: number;
}

/** With the database, this browser keeps only a copy, for the next visit to open right; without it (demo), this is where they live. */
const KEY = 'tn1-faixas-abertas';
let saved: SavedOpening[] = [];
const listeners = new Set<() => void>();

try {
  saved = JSON.parse(localStorage.getItem(KEY) ?? '[]');
} catch {
  /* no copy, or one that cannot be read */
}

function show(next: SavedOpening[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch (err) {
    if (!db) throw err;
  }
  saved = next;
  listeners.forEach((tell) => tell());
}

export const useDiscOpenings = (): SavedOpening[] =>
  useSyncExternalStore(
    (tell) => {
      listeners.add(tell);
      return () => listeners.delete(tell);
    },
    () => saved
  );

export const isOpeningSaved = (projectId: string): boolean => saved.some((s) => s.projectId === projectId);

/** The disc with what is open on it. Only in the demo, a disc nobody chose for has its first two songs open, to see how it is. */
export function withOpening(disc: MusicProject, all: SavedOpening[]): MusicProject {
  const chosen = all.find((s) => s.projectId === disc.id);
  const first = firstOpening(disc);
  return { ...disc, opening: chosen ?? (isDemoMode ? { ...first, open: [1, 2] } : first) };
}

export async function loadDiscOpenings(): Promise<void> {
  if (!db) return;
  const next = await cloudListOpenings(db);
  if (JSON.stringify(next) !== JSON.stringify(saved)) show(next);
}

export async function saveDiscOpening({ id, artistName }: MusicProject, { open, bonus, opensAt }: DiscOpening): Promise<void> {
  const next: SavedOpening = {
    projectId: id,
    artistName,
    open: [...open].sort((a, b) => a - b),
    ...(bonus !== undefined && { bonus }),
    ...(opensAt !== undefined && { opensAt }),
    updatedAt: Date.now(),
  };
  if (db) await cloudSaveOpening(db, next);
  show([...saved.filter((s) => s.projectId !== id), next]);
}

/** The songs went to the database, which opens nothing by itself: a disc nobody chose for yet starts as the app shows it. */
export async function startOpening(disc: MusicProject): Promise<void> {
  if (db && !(await cloudHasOpening(db, disc.id))) await saveDiscOpening(disc, firstOpening(disc));
}
