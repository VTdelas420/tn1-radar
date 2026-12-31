import { useSyncExternalStore } from 'react';
import type { Release, ShopState } from '../types/releases';
import { db } from './firebase';
import { cloudDeleteRelease, cloudLoadShop, cloudSaveRelease, cloudSetOut } from './releasesCloud';

/**
 * What is in the shop. With the database, this browser keeps a copy of what is public, so that the
 * next visit opens right; without it (demo), this is where it lives.
 */
const KEY = 'tn1-loja';
let state: ShopState = { out: [], releases: [] };
const listeners = new Set<() => void>();

try {
  state = { ...state, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') };
} catch {
  /* no copy, or one that cannot be read: the app opens with the discs it brings */
}

const keep = (next: ShopState) =>
  localStorage.setItem(KEY, JSON.stringify(db ? { ...next, releases: next.releases.filter((r) => r.published) } : next));
function show(next: ShopState) {
  if (db) {
    try {
      keep(next);
    } catch {
      /* no room in this browser: it is only a copy */
    }
  } else keep(next);
  state = next;
  listeners.forEach((tell) => tell());
}

export const useShopState = (): ShopState =>
  useSyncExternalStore(
    (tell) => {
      listeners.add(tell);
      return () => listeners.delete(tell);
    },
    () => state
  );

export async function loadShop(isTeam: boolean): Promise<void> {
  if (!db) return;
  const next = await cloudLoadShop(db, isTeam);
  if (JSON.stringify(next) !== JSON.stringify(state)) show(next);
}

export async function saveRelease(release: Release): Promise<void> {
  if (db) await cloudSaveRelease(db, release);
  show({ ...state, releases: [...state.releases.filter((r) => r.id !== release.id), release] });
}

/** Only one that was never in the shop: nobody can have it yet. */
export async function deleteRelease(id: string): Promise<void> {
  if (db) await cloudDeleteRelease(db, id);
  show({ ...state, releases: state.releases.filter((r) => r.id !== id) });
}

export async function setInShop(id: string, inShop: boolean): Promise<void> {
  const out = inShop ? state.out.filter((x) => x !== id) : [...new Set([...state.out, id])];
  const first = inShop && state.releases.some((r) => r.id === id && !r.published);
  if (db) await cloudSetOut(db, out, first ? id : undefined);
  show({ out, releases: state.releases.map((r) => (r.id === id && first ? { ...r, published: true } : r)) });
}
