import { useMemo, useRef } from 'react';
import { LIBRARY_SAMPLE_IDS } from '../data/tn1Discs';
import type { MusicProject } from '../types/music';
import { discPlaces, shopOrder } from '../utils/shopOrder';
import { luck, useShopDraw } from './shopDraw';

/** Only on this computer: /?lacrados=2 leaves the last two sample discs out of the person's, /?loja=50 adds discs to buy and /?estante=30 discs of the person's */
const asked = (name: string) => (import.meta.env.DEV ? Number(new URLSearchParams(location.search).get(name)) : 0);

/** Test phase: the discs that are everyone's without a code */
export const sampleIds = LIBRARY_SAMPLE_IDS.slice(0, LIBRARY_SAMPLE_IDS.length - asked('lacrados'));

/** Only for tests: each with its own files, to weigh as much as a real one */
const fakeDiscs = (discs: MusicProject[], many: number, name: string): MusicProject[] =>
  Array.from({ length: discs.length ? many : 0 }, (_, i) => {
    const disc = discs[i % discs.length];
    return {
      ...disc,
      id: `${name}-${i}`,
      slug: '',
      artistName: `Artista ${i % 5 ? i : 0}`,
      coverArt: `${disc.coverArt}?n=${i}`,
      artwork: disc.artwork && { ...disc.artwork, backCover: disc.artwork.backCover && `${disc.artwork.backCover}?n=${i}` },
    };
  });

export interface DiscList {
  /** First the person's, then the others, in the order drawn */
  discs: MusicProject[];
  isMine: (disc: MusicProject) => boolean;
  /** Where each one stands around the circle: the person's one by one, the others one place for each artist */
  places: number[][];
  /** Another draw, another number */
  draw: number;
}

/** Every disc on the shelf. `hold`: with a disc open, a new draw waits, so that nothing moves under the person's hand. */
export function useDiscList(mine: MusicProject[], inShop: MusicProject[], hold: boolean): DiscList {
  const latest = useShopDraw();
  const kept = useRef(latest);
  if (!hold) kept.current = latest;
  const draw = kept.current;
  return useMemo(() => {
    const own = [...mine, ...fakeDiscs(inShop, asked('estante'), 'meu')];
    const ids = new Set(own.map((d) => d.id));
    const others = shopOrder([...inShop.filter((p) => p.cd && !ids.has(p.id)), ...fakeDiscs(inShop, asked('loja'), 'teste')], luck);
    return { discs: [...own, ...others], isMine: (disc) => ids.has(disc.id), places: discPlaces(own.length, others), draw };
  }, [mine, inShop, draw]);
}
