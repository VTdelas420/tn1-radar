import type { MusicProject } from '../types/music';

/**
 * One active release per artist: the map shows only each artist's current
 * release; older ones stay on the artist's page as an archive.
 *
 * `mapStatus` is stored on each release ('active' | 'archived'). Releases saved
 * before this field existed have none; `resolveActiveReleases` decides for them
 * without writing anything (a safe, repeatable migration).
 */

export type MapStatus = 'active' | 'archived';

/** The account that owns a release, or its artist name for demo/local releases. */
export function artistKey(p: Pick<MusicProject, 'ownerUid' | 'artistName'>): string {
  return p.ownerUid ? `uid:${p.ownerUid}` : `name:${p.artistName.trim().toLowerCase()}`;
}

/** When a release was published: createdAt, else its release date, else 0. */
export function publishedAt(p: Pick<MusicProject, 'createdAt' | 'releaseDate'>): number {
  if (typeof p.createdAt === 'number') return p.createdAt;
  const t = Date.parse(p.releaseDate);
  return Number.isFinite(t) ? t : 0;
}

/** Newest first; ties broken by id so the order never depends on load order. */
export function newestFirst<T extends Pick<MusicProject, 'id' | 'createdAt' | 'releaseDate'>>(a: T, b: T): number {
  return publishedAt(b) - publishedAt(a) || (a.id < b.id ? 1 : a.id > b.id ? -1 : 0);
}

/**
 * Gives every release a definite mapStatus, at most one 'active' per artist.
 * Deterministic rule per artist:
 *   1. among releases explicitly marked 'active', keep the newest;
 *   2. if none, the newest release without a status becomes active;
 *   3. everything else is archived.
 * (A release explicitly 'archived' stays archived.)
 */
export function resolveActiveReleases<T extends MusicProject>(projects: T[]): T[] {
  const byArtist = new Map<string, T[]>();
  for (const p of projects) {
    const key = artistKey(p);
    const list = byArtist.get(key);
    if (list) list.push(p);
    else byArtist.set(key, [p]);
  }
  const activeIds = new Set<string>();
  for (const list of byArtist.values()) {
    const sorted = [...list].sort(newestFirst);
    const pick =
      sorted.find((p) => p.mapStatus === 'active') ?? sorted.find((p) => p.mapStatus === undefined);
    if (pick) activeIds.add(pick.id);
  }
  return projects.map((p) => {
    const mapStatus: MapStatus = activeIds.has(p.id) ? 'active' : 'archived';
    return p.mapStatus === mapStatus ? p : { ...p, mapStatus };
  });
}

/** Local update when an artist publishes: the new release is active, their previous one archived. */
export function activateRelease<T extends MusicProject>(projects: T[], release: T): T[] {
  const key = artistKey(release);
  const others = projects
    .filter((p) => p.id !== release.id)
    .map((p) => (artistKey(p) === key && p.mapStatus !== 'archived' ? { ...p, mapStatus: 'archived' as const } : p));
  return [{ ...release, mapStatus: 'active' }, ...others];
}

/** On the map: the artist's current release, once we know where it is from. */
export function isOnMap(p: Pick<MusicProject, 'mapStatus' | 'city'>): boolean {
  return p.mapStatus !== 'archived' && p.city !== '';
}
