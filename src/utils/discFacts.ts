import type { MusicProject } from '../types/music';

/** "2 de fevereiro de 2027" when the day is known, else what is ("2025"). */
export function releaseText(releaseDate: string): string {
  const [y, m, d] = releaseDate.split('-').map(Number);
  return d ? new Date(y, m - 1, d).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' }) : releaseDate.slice(0, 4);
}

/** Its day is known and has not come yet */
export function comesLater(releaseDate: string, now = Date.now()): boolean {
  const [y, m, d] = releaseDate.split('-').map(Number);
  return Boolean(d) && new Date(y, m - 1, d).getTime() > now;
}

/** "2025 · 7 faixas · 16 min", leaving out whatever we don't know. */
export function discFacts({ releaseDate, tracks }: Pick<MusicProject, 'releaseDate' | 'tracks'>, now = Date.now()): string {
  const minutes = Math.round(tracks.reduce((sum, t) => sum + t.durationSec, 0) / 60);
  return [
    comesLater(releaseDate, now) ? `sai em ${releaseText(releaseDate)}` : releaseDate.slice(0, 4),
    tracks.length > 0 && `${tracks.length} ${tracks.length === 1 ? 'faixa' : 'faixas'}`,
    minutes > 0 && `${minutes} min`,
  ]
    .filter(Boolean)
    .join(' · ');
}
