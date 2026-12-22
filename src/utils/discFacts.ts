import type { MusicProject } from '../types/music';

/** "2025 · 7 faixas · 16 min", leaving out whatever we don't know. */
export function discFacts({ releaseDate, tracks }: Pick<MusicProject, 'releaseDate' | 'tracks'>): string {
  const minutes = Math.round(tracks.reduce((sum, t) => sum + t.durationSec, 0) / 60);
  return [
    releaseDate.slice(0, 4),
    tracks.length > 0 && `${tracks.length} ${tracks.length === 1 ? 'faixa' : 'faixas'}`,
    minutes > 0 && `${minutes} min`,
  ]
    .filter(Boolean)
    .join(' · ');
}
