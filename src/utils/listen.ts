import type { MusicProject } from '../types/music';

/** Where the music plays (the app has no player): the release's own page on Spotify or another service. */
export function listenLink(project: Pick<MusicProject, 'listenUrl'>): { url: string; label: string } | null {
  let url: URL;
  try {
    url = new URL(project.listenUrl?.trim() ?? '');
  } catch {
    return null;
  }
  // Only web addresses become links (never javascript: and the like)
  if (url.protocol !== 'https:') return null;
  const isSpotify = url.hostname === 'open.spotify.com' || url.hostname === 'spotify.link';
  return { url: url.href, label: isSpotify ? 'Ouvir no Spotify' : 'Ouvir' };
}
