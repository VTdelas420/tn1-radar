/**
 * What an artist sends to who has their discs. Two things, each in its place, so that it never
 * becomes a feed: one note per disc, and music that opens only in a place of the city. The music
 * waits for the team's yes.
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
  /** It came with a back cover, seen by who got the music */
  hasBack?: true;
  songs: PlaceSong[];
  city: string;
  state: string;
  coordinates: { lat: number; lng: number };
}

export type ArtistDrop = DiscNote | PlaceMusic;

export const MAX_PLACE_SONGS = 12;

/** The artist's name as a document id, the same as `artistId` in firestore.rules. */
export const artistId = (name: string): string => name.replaceAll('/', '-');

export const isPlaceMusic = (drop: ArtistDrop): drop is PlaceMusic => drop.kind === 'music';

export const songCount = (n: number): string => `${n} ${n === 1 ? 'faixa' : 'faixas'}`;

type Disc = { id: string; artistName: string };

/** What goes with one disc: its note and the music of its artist still waiting on the map. */
export function dropsOfDisc(drops: ArtistDrop[], disc: Disc, redeemed: string[]) {
  const theirs = drops.filter((d) => d.artistName === disc.artistName && d.status === 'live').sort((a, b) => b.createdAt - a.createdAt);
  return {
    note: theirs.find((d): d is DiscNote => d.kind === 'note' && d.projectId === disc.id),
    music: theirs.filter(isPlaceMusic).filter((d) => !redeemed.includes(d.id)),
  };
}

/** Ids of what arrived for these discs and the person has not seen yet. */
export function unseenDrops(drops: ArtistDrop[], discs: Disc[], redeemed: string[], seen: string[]): string[] {
  const ids = discs.flatMap((disc) => {
    const { note, music } = dropsOfDisc(drops, disc, redeemed);
    return [note, ...music].flatMap((d) => d?.id ?? []);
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

/** A note cut where its links are, so that they open with a tap. */
export function noteParts(text: string): { text: string; url?: string }[] {
  return text
    .split(/(https?:\/\/\S*[^\s.,;:!?)])/)
    .filter(Boolean)
    .map((part) => (/^https?:\/\//.test(part) ? { text: part.replace(/^https?:\/\/(www\.)?/, ''), url: part } : { text: part }));
}

/** Music left in a place opens this close to it (phones are often wrong by some tens of meters) */
export const OPEN_METERS = 100;
/** ...as long as the phone knows where it is within this much */
export const SURE_METERS = 100;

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
