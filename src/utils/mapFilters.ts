import type { MusicProject } from '../types/music';
import { currentOccurrence, type CityEvent } from '../types/events';
import { publishedAt } from './activeReleases';

/**
 * Time and entry filters for the map. Every rule is objective (dates and
 * prices), the same for everyone — never popularity.
 */
export interface MapFilters {
  /** AGORA: events happening or starting soon, releases from the last days */
  now: boolean;
  eventTime: 'any' | 'today' | 'week';
  eventEntry: 'any' | 'free' | 'paid';
  /** Only releases published in the last 30 days */
  recentReleases: boolean;
}

export const NO_FILTERS: MapFilters = { now: false, eventTime: 'any', eventEntry: 'any', recentReleases: false };

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
/** AGORA looks this far ahead for events and this far back for releases */
export const NOW_EVENT_WINDOW = 6 * HOUR;
export const NOW_RELEASE_WINDOW = 7 * DAY;
export const RECENT_RELEASE_WINDOW = 30 * DAY;

/** How many of the secondary filters (the drawer) are on */
export function activeFilterCount(f: MapFilters) {
  return (f.eventTime !== 'any' ? 1 : 0) + (f.eventEntry !== 'any' ? 1 : 0) + (f.recentReleases ? 1 : 0);
}

function endOfToday(now: number) {
  const d = new Date(now);
  d.setHours(23, 59, 59, 999);
  return d.getTime();
}

export function releasePasses(p: MusicProject, f: MapFilters, now = Date.now()) {
  const age = now - publishedAt(p);
  if (f.now && age > NOW_RELEASE_WINDOW) return false;
  if (f.recentReleases && age > RECENT_RELEASE_WINDOW) return false;
  return true;
}

export function eventPasses(ev: CityEvent, f: MapFilters, now = Date.now()) {
  const occ = currentOccurrence(ev, now);
  if (!occ) return false;
  if (f.now && occ.startsAt > now + NOW_EVENT_WINDOW) return false;
  if (f.eventTime === 'today' && occ.startsAt > endOfToday(now)) return false;
  if (f.eventTime === 'week' && occ.startsAt > now + 7 * DAY) return false;
  if (f.eventEntry !== 'any' && ev.entry !== f.eventEntry) return false;
  return true;
}
