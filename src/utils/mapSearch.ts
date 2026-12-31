import { shownName } from '../data/artists';
import type { MusicProject } from '../types/music';
import type { CityEvent } from '../types/events';
import { artistKey, isOnMap, newestFirst } from './activeReleases';

/** Something the map search can take you to. */
export type SearchResult =
  | { kind: 'artist'; id: string; label: string; sub: string; release: MusicProject }
  | { kind: 'release'; id: string; label: string; sub: string; release: MusicProject }
  | { kind: 'event'; id: string; label: string; sub: string; event: CityEvent }
  | { kind: 'place'; id: string; label: string; sub: string; lat: number; lng: number; zoom: number };

export interface SearchPlace {
  name: string;
  /** "RA do DF", "Cidade do Entorno" or "Bairro de Ceilândia" */
  sub: string;
  lat: number;
  lng: number;
  zoom: number;
}

/** Lowercase, without accents, single spaces: "Ceilândia " -> "ceilandia" */
export function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/** 0 = starts with the query, 1 = a word starts with it, 2 = contains it, -1 = no match */
function score(text: string, q: string): number {
  const t = normalize(text);
  if (t.startsWith(q)) return 0;
  if (t.includes(` ${q}`) || t.includes(`(${q}`)) return 1;
  return t.includes(q) ? 2 : -1;
}

function best<T>(items: T[], texts: (item: T) => string[], q: string, limit: number): T[] {
  return items
    .map((item, i) => {
      const scores = texts(item).map((t) => score(t, q)).filter((s) => s >= 0);
      return { item, i, s: scores.length ? Math.min(...scores) : -1 };
    })
    .filter((x) => x.s >= 0)
    .sort((a, b) => a.s - b.s || a.i - b.i)
    .slice(0, limit)
    .map((x) => x.item);
}

/** The shop's search, by the name of the artist or of the disc. With nothing written, all of them, from A to Z by artist: nobody comes first. */
export function searchDiscs<T extends Pick<MusicProject, 'title' | 'artistName'>>(query: string, discs: T[]): T[] {
  const byName = [...discs].sort(
    (a, b) => shownName(a.artistName).localeCompare(shownName(b.artistName), 'pt-BR') || a.title.localeCompare(b.title, 'pt-BR')
  );
  const q = normalize(query);
  return q ? best(byName, (d) => [shownName(d.artistName), d.artistName, d.title], q, byName.length) : byName;
}

/**
 * Results for the map search, grouped: artists first, then releases on the
 * map, events still to come and places. Order inside each group is by how well the text
 * matches (never by popularity). Archived releases are not searched.
 */
export function searchMap(
  query: string,
  data: { projects: MusicProject[]; events: CityEvent[]; places: SearchPlace[] },
  limitPerGroup = 4
): SearchResult[] {
  const q = normalize(query);
  if (q.length < 2) return [];
  const onMap = data.projects.filter(isOnMap);

  const places = best(data.places, (p) => [p.name], q, limitPerGroup).map<SearchResult>((p) => ({
    kind: 'place',
    id: `place:${p.name}:${p.sub}`,
    label: p.name,
    sub: p.sub,
    lat: p.lat,
    lng: p.lng,
    zoom: p.zoom,
  }));

  // One entry per artist that has a release on the map
  const artists = new Map<string, MusicProject>();
  for (const p of [...onMap].sort(newestFirst)) {
    const key = artistKey(p.artistName);
    if (!artists.has(key)) artists.set(key, p);
  }
  const artistResults = best([...artists.values()], (p) => [shownName(p.artistName), p.artistName, p.artistHandle], q, limitPerGroup).map<SearchResult>((p) => ({
    kind: 'artist',
    id: `artist:${artistKey(p.artistName)}`,
    label: shownName(p.artistName),
    sub: p.genre ? `${p.genre} em ${p.city}` : p.city,
    release: p,
  }));

  const releases = best(onMap, (p) => [p.title, p.genre, p.subgenre, ...(p.tags ?? [])], q, limitPerGroup).map<SearchResult>((p) => ({
    kind: 'release',
    id: `release:${p.id}`,
    label: p.title,
    sub: `${shownName(p.artistName)}, ${p.city}`,
    release: p,
  }));

  const events = best(data.events, (e) => [e.title, e.venueName], q, limitPerGroup).map<SearchResult>((e) => ({
    kind: 'event',
    id: `event:${e.id}`,
    label: e.title,
    sub: `${e.venueName}, ${e.city}`,
    event: e,
  }));

  return [...artistResults, ...releases, ...events, ...places];
}
