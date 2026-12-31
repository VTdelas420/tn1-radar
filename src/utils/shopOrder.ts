import type { MusicProject } from '../types/music';
import { artistKey } from './activeReleases';

/**
 * The order of the discs to buy is drawn, so that nobody has an advantage: first the artists, then each one's discs.
 * Having more discs gives no more chances. `luck` gives the same number for the same key while the draw lasts.
 */
export function shopOrder<T extends Pick<MusicProject, 'id' | 'artistName'>>(discs: T[], luck: (key: string) => number): T[] {
  return groupByArtist(discs)
    .sort(([a], [b]) => luck(`artist ${artistKey(a.artistName)}`) - luck(`artist ${artistKey(b.artistName)}`))
    .flatMap((group) => [...group].sort((a, b) => luck(a.id) - luck(b.id)));
}

/** Where the discs of the list stand: the first `own` ones, the person's, have a place each; the others, one for each artist. */
export function discPlaces(own: number, others: Pick<MusicProject, 'artistName'>[]): number[][] {
  return [...Array.from({ length: own }, (_, i) => [i]), ...groupByArtist(others).map((group) => group.map((d) => own + others.indexOf(d)))];
}

/** The discs of each artist, in the order they came */
export function groupByArtist<T extends Pick<MusicProject, 'artistName'>>(discs: T[]): T[][] {
  const groups = new Map<string, T[]>();
  for (const d of discs) {
    const key = artistKey(d.artistName);
    const group = groups.get(key);
    if (group) group.push(d);
    else groups.set(key, [d]);
  }
  return [...groups.values()];
}
