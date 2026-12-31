import { useSyncExternalStore } from 'react';

/** The shop's draw (shopOrder.ts) lasts while the app is open. Whoever leaves the app for a while and comes back finds another one. */
const AWAY_MS = 60_000;
let lucks = new Map<string, number>();
let number = 0;
let left = Infinity;
const listening = new Set<() => void>();

document.addEventListener('visibilitychange', () => {
  if (document.hidden) left = Date.now();
  else if (Date.now() - left > AWAY_MS) {
    lucks = new Map();
    number++;
    listening.forEach((tell) => tell());
  }
});

export const luck = (key: string) => {
  let mine = lucks.get(key);
  if (mine === undefined) lucks.set(key, (mine = Math.random()));
  return mine;
};

/** The number of the draw: another number, another order */
export const useShopDraw = () =>
  useSyncExternalStore(
    (tell) => {
      listening.add(tell);
      return () => listening.delete(tell);
    },
    () => number
  );
