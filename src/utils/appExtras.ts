import type { MusicProject } from '../types/music';

/** What a CD sold in the app opens and one sold outside does not: shown to who is buying. */
export function appExtras(disc: MusicProject, copy?: number): string[] {
  return [
    disc.player && 'O disco inteiro para ouvir no app',
    disc.artistVideo && 'O trailer do projeto',
    'As informações do projeto, com os créditos',
    copy && `A cópia número ${copy} guardada na sua conta`,
  ].filter((x): x is string => Boolean(x));
}
