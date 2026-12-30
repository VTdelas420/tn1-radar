/**
 * What an artist sends to who has their discs. Three things, each in its place, so that it never
 * becomes a feed: one note per disc, clips beside the disc, and music that opens only in a place
 * of the city. Clips and music wait for the team's yes.
 */
interface DropBase {
  id: string;
  /** As on the disc */
  artistName: string;
  createdAt: number;
  /** 'off': the artist took the music off the map, and who has it keeps it. 'hidden': the team said no. */
  status: 'waiting' | 'live' | 'off' | 'hidden';
}

/** One per disc: a new one takes the place of the one before. */
export interface DiscNote extends DropBase {
  kind: 'note';
  projectId: string;
  text: string;
}

export interface DiscClip extends DropBase {
  kind: 'clip';
  projectId: string;
  title: string;
  youtubeId: string;
}

export interface PlaceSong {
  title: string;
  durationSec: number;
  type: string;
  /** Pieces of the file in the database */
  parts: number;
}

/** One or more songs, in the artist's order, that a person gets by going to the place. */
export interface PlaceMusic extends DropBase {
  kind: 'music';
  title: string;
  text?: string;
  songs: PlaceSong[];
  city: string;
  state: string;
  coordinates: { lat: number; lng: number };
}

export type ArtistDrop = DiscNote | DiscClip | PlaceMusic;

export const MAX_PLACE_SONGS = 12;

/** The artist's name as a document id, the same as `artistId` in firestore.rules. */
export const artistId = (name: string): string => name.replaceAll('/', '-');

export const isPlaceMusic = (drop: ArtistDrop): drop is PlaceMusic => drop.kind === 'music';

export const songCount = (n: number): string => `${n} ${n === 1 ? 'faixa' : 'faixas'}`;

type Disc = { id: string; artistName: string };

/** What goes with one disc: its note, its clips and the music of its artist still waiting on the map. */
export function dropsOfDisc(drops: ArtistDrop[], disc: Disc, redeemed: string[]) {
  const theirs = drops.filter((d) => d.artistName === disc.artistName && d.status === 'live').sort((a, b) => b.createdAt - a.createdAt);
  return {
    note: theirs.find((d): d is DiscNote => d.kind === 'note' && d.projectId === disc.id),
    clips: theirs.filter((d): d is DiscClip => d.kind === 'clip' && d.projectId === disc.id),
    music: theirs.filter(isPlaceMusic).filter((d) => !redeemed.includes(d.id)),
  };
}

/** Ids of what arrived for these discs and the person has not seen yet. */
export function unseenDrops(drops: ArtistDrop[], discs: Disc[], redeemed: string[], seen: string[]): string[] {
  const ids = discs.flatMap((disc) => {
    const { note, clips, music } = dropsOfDisc(drops, disc, redeemed);
    return [note, ...clips, ...music].flatMap((d) => d?.id ?? []);
  });
  return [...new Set(ids)].filter((id) => !seen.includes(id));
}

/** The promise under a disc whose artist has music in the city. The article only when the artist told us which. */
export function musicPromise(artistName: string, article: 'o' | 'a' | undefined, owned: boolean): string {
  const name = article ? `${article} ${artistName}` : artistName;
  return owned
    ? `A música que ${name} deixa pela cidade aparece no seu mapa.`
    : `Com este disco, você resgata a música que ${name} deixa pela cidade.`;
}

/** The video's id in a YouTube address, or null. Only YouTube: a clip is a finished video, not any link. */
export function youtubeId(raw: string): string | null {
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return null;
  }
  const host = url.hostname.replace(/^(www|m|music)\./, '');
  const [, first, second] = url.pathname.split('/');
  const id =
    host === 'youtu.be' ? first : host !== 'youtube.com' ? '' : first === 'watch' ? url.searchParams.get('v') : ['shorts', 'embed', 'live'].includes(first) ? second : '';
  return id && /^[\w-]{11}$/.test(id) ? id : null;
}

/** Music left in a place opens this close to it (phones are often wrong by some tens of meters) */
export const OPEN_METERS = 100;

export function metersBetween(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const rad = Math.PI / 180;
  const h =
    Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lng - a.lng) * rad) / 2) ** 2;
  return 2 * 6_371_000 * Math.asin(Math.sqrt(h));
}

export function distanceText(meters: number): string {
  if (meters < 1000) return `Faltam ${Math.max(10, Math.round(meters / 10) * 10)} metros`;
  const km = meters < 10_000 ? Math.round(meters / 100) / 10 : Math.round(meters / 1000);
  return `${km < 2 ? 'Falta' : 'Faltam'} ${km.toLocaleString('pt-BR')} km`;
}
