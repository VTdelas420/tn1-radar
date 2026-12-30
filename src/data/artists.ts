import { artistKey } from '../utils/activeReleases';

/**
 * The artists' pages, filled in from what each one sends (tn1/ficha-do-disco.md). Facts only: what we
 * were not told stays out, and the page hides it. Photos: src/assets/artistas/<name>.jpg, square,
 * imported here.
 */
export interface ArtistInfo {
  /** As on the disc */
  name: string;
  photo?: string;
  /** "o Malcher", "a …": only when we were told; without it the texts use the name alone */
  article?: 'o' | 'a';
  bio?: string;
  /** Instagram, Spotify…: the name of the service comes from the address */
  links?: string[];
}

const ARTISTS: ArtistInfo[] = [
  { name: 'Arbage', article: 'o' },
  { name: 'Malcher', article: 'o' },
  { name: 'Savita', article: 'o' },
];

export const artistInfo = (name: string): ArtistInfo | undefined => ARTISTS.find((a) => artistKey(a.name) === artistKey(name));
