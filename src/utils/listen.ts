import type { MusicProject } from '../types/music';

export interface ProjectLink {
  url: string;
  /** Service name, as shown on the button */
  name: string;
}

const SERVICES: [host: string, name: string][] = [
  ['open.spotify.com', 'Spotify'],
  ['spotify.link', 'Spotify'],
  ['music.youtube.com', 'YouTube Music'],
  ['youtube.com', 'YouTube'],
  ['youtu.be', 'YouTube'],
  ['music.apple.com', 'Apple Music'],
  ['deezer.com', 'Deezer'],
  ['tidal.com', 'Tidal'],
  ['soundcloud.com', 'SoundCloud'],
  ['bandcamp.com', 'Bandcamp'],
  ['instagram.com', 'Instagram'],
  ['tiktok.com', 'TikTok'],
];

/** A web address with the name of its service, or null when it is not a safe link. */
export function webLink(raw?: string): ProjectLink | null {
  let url: URL;
  try {
    url = new URL(raw?.trim() ?? '');
  } catch {
    return null;
  }
  // Only web addresses become links (never javascript: and the like)
  if (url.protocol !== 'https:') return null;
  const host = url.hostname.replace(/^www\./, '');
  const known = SERVICES.find(([h]) => host === h || host.endsWith(`.${h}`));
  return { url: url.href, name: known?.[1] ?? host };
}

/** Where the music plays (the app has no player): the release's own page on Spotify or another service. */
export function listenLink(project: Pick<MusicProject, 'listenUrl'>): { url: string; label: string } | null {
  const link = webLink(project.listenUrl);
  return link && { url: link.url, label: link.name === 'Spotify' ? 'Ouvir no Spotify' : 'Ouvir' };
}

/** Every place the project is on: where to listen first, then the others, without repeats. */
export function projectLinks(project: Pick<MusicProject, 'listenUrl' | 'links'>): ProjectLink[] {
  const all = [project.listenUrl, ...(project.links ?? [])].flatMap((raw) => webLink(raw) ?? []);
  return all.filter((l, i) => all.findIndex((other) => other.url === l.url) === i);
}
