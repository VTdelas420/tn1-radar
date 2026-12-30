import { webLink } from './listen';

export const MAX_PROFILE_LINKS = 5;

/** What the artist typed, as web addresses: "@name" is an Instagram, and "https://" may be missing. */
export function profileLinks(typed: string[]): { links: string[]; wrong: string[] } {
  const links: string[] = [];
  const wrong: string[] = [];
  for (const raw of typed.map((t) => t.trim()).filter(Boolean)) {
    const address = /^@[\w.]+$/.test(raw)
      ? `https://www.instagram.com/${raw.slice(1)}`
      : `https://${raw.replace(/^https?:\/\//i, '')}`;
    const link = /\s/.test(raw) ? null : webLink(address);
    if (!link || !new URL(link.url).hostname.includes('.') || link.url.length > 300) wrong.push(raw);
    else if (!links.includes(link.url)) links.push(link.url);
  }
  return { links, wrong };
}
