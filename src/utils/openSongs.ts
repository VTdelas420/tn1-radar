import type { DiscOpening, MusicProject } from '../types/music';
import { comesLater } from './discFacts';

/** Midnight in Brasília of a day written as 2027-02-02 */
export const dayStart = (day: string): number => {
  const [y, m, d] = day.split('-').map(Number);
  return Date.UTC(y, m - 1, d, 3);
};
/** That day again, as 2027-02-02 */
export const dayOf = (ms: number): string => new Date(ms - 3 * 3_600_000).toISOString().slice(0, 10);

/** What counts until the artist chooses: a disc already on Spotify is open, and one that comes out later opens that day. */
export function firstOpening({ listenUrl, releaseDate }: Pick<MusicProject, 'listenUrl' | 'releaseDate'>, now = Date.now()): DiscOpening {
  if (comesLater(releaseDate, now)) return { open: [], opensAt: dayStart(releaseDate) };
  // Zero: it opened long ago, on a day nobody wrote down
  return listenUrl ? { open: [], opensAt: 0 } : { open: [] };
}

/** The same rule as in firestore.rules (openToAll). The bonus is only on the CD, whatever else was chosen. */
export const isOpenSong = ({ open, bonus, opensAt }: DiscOpening, track: number, now = Date.now()): boolean =>
  track !== bonus && (open.includes(track) || (opensAt !== undefined && now >= opensAt));

/** The day the disc comes to Spotify, while it is still ahead: "2 de fevereiro", with the year only when it is far */
export function spotifyDay({ opensAt }: DiscOpening, now = Date.now()): string | null {
  if (!opensAt || opensAt <= now) return null;
  const isFar = opensAt - now > 300 * 86_400_000;
  return new Date(opensAt).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', ...(isFar && { year: 'numeric' }), timeZone: 'America/Sao_Paulo' });
}
