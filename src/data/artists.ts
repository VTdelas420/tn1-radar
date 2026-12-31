import { artistKey } from '../utils/activeReleases';

/**
 * The artists' pages. Each artist fills in their own (ArtistProfileForm.tsx); until they do, the page
 * shows what is here. Facts only: what we were not told stays out, and the page hides it.
 */
export interface ArtistInfo {
  /** As on the disc */
  name: string;
  /** How the artist writes it, when it is not as on the disc */
  shown?: string;
  photo?: string;
  /** "o Malcher", "a …": only when we were told; without it the texts use the name alone */
  article?: 'o' | 'a';
  /** Where they are from: city and state */
  from?: string;
  bio?: string;
  /** Instagram, Spotify…: the name of the service comes from the address */
  links?: string[];
}

const ARTISTS: ArtistInfo[] = [
  { name: 'Arbage', article: 'o', from: 'Águas Lindas de Goiás, GO' },
  { name: 'Malcher', article: 'o', from: 'Samambaia, DF' },
  { name: 'Savita', shown: 'savita', article: 'o', from: 'Águas Lindas de Goiás, GO' },
];

/** What the artist saved. It replaces the whole list above, for what they erased has to go. */
export interface ArtistProfile {
  /** As on the disc: it links the profile to the discs and never changes */
  artistName: string;
  /** How they want to be called in the app */
  shownName?: string;
  /** A small JPEG, as text (data:image/jpeg) */
  photo?: string;
  from?: string;
  bio?: string;
  links?: string[];
  updatedAt: number;
}

let saved = new Map<string, ArtistProfile>();
/** Only for lib/artistProfiles.ts, which reads and keeps them. */
export const setArtistProfiles = (profiles: ArtistProfile[]): void => {
  saved = new Map(profiles.map((p) => [artistKey(p.artistName), p]));
};

const cameWith = (name: string) => ARTISTS.find((a) => artistKey(a.name) === artistKey(name));

/** `name`: as on the disc. */
export const artistInfo = (name: string): ArtistInfo | undefined => {
  const known = cameWith(name);
  const profile = saved.get(artistKey(name));
  if (!profile) return known;
  const { photo, from, bio, links } = profile;
  return { name, article: known?.article, photo, from, bio, links };
};

/** The name to show on the screen. The one on the disc is still what links discs, orders and music. */
export const shownName = (name: string): string => saved.get(artistKey(name))?.shownName || cameWith(name)?.shown || name;
