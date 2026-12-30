/**
 * Something an artist leaves on the map (a photo, a video, a note). It belongs to the
 * artist, not to a disc: whoever has any disc by them sees everything they leave, and
 * nobody else sees a sign of it. Leaving something is always the artist's choice.
 */
export type DropKind = 'photo' | 'video' | 'note';

export interface ArtistDrop {
  id: string;
  artistName: string;
  /** Profile photo shown on the pin; without one the pin shows the artist's initial */
  artistPhoto?: string;
  kind: DropKind;
  title: string;
  text?: string;
  photoUrl?: string;
  videoUrl?: string;
  city: string;
  state: string;
  coordinates: { lat: number; lng: number };
  createdAt: number;
}

export const DROP_LABEL: Record<DropKind, string> = { photo: 'Foto', video: 'Vídeo', note: 'Recado' };

/** Same artist even when the name was typed with other capitals, accents or spaces */
export function artistKey(name: string): string {
  return name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().replace(/\s+/g, ' ').toLowerCase();
}

/** What this person sees: only from artists they have a disc by. */
export function visibleDrops(drops: ArtistDrop[], owned: { artistName: string }[]): ArtistDrop[] {
  const mine = new Set(owned.map((cd) => artistKey(cd.artistName)));
  return drops.filter((d) => mine.has(artistKey(d.artistName)));
}

/** The disc only promises something on the map when the artist has already left something. */
export function hasDrops(drops: ArtistDrop[], artistName: string): boolean {
  const key = artistKey(artistName);
  return drops.some((d) => artistKey(d.artistName) === key);
}

/** The promise on the disc's page. "@name" style and band names read better without an article. */
export function dropsPromise(artistName: string): string {
  return `Com este disco, você vê no mapa o que ${artistName} deixa pela cidade.`;
}
