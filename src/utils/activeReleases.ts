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

/** "Pirâmide Nº 2" → "piramide-n-2", for page addresses. Empty when there is no letter it can use. */
export function slugify(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

/**
 * Who an artist is, from their name: the team publishes for everyone, so the account that
 * published says nothing about whose disc it is. Also the artist's page address and the id
 * of their document in `activeReleases`.
 */
export function artistKey(name: string): string {
  // A name with no latin letters still gets a key of its own
  return slugify(name) || [...name.trim()].map((c) => c.codePointAt(0)!.toString(36)).join('-').slice(0, 80) || 'artista';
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
    const key = artistKey(p.artistName);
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

/** On the map: the artist's current release, once we know where it is from. */
export function isOnMap(p: Pick<MusicProject, 'mapStatus' | 'city'>): boolean {
  return p.mapStatus !== 'archived' && p.city !== '';
}
