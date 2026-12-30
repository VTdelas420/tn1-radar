import { useSyncExternalStore } from 'react';
import { setArtistProfiles, type ArtistProfile } from '../data/artists';
import { cloudListProfiles, cloudSaveProfile } from './artistProfilesCloud';
import { db } from './firebase';

/**
 * The artists' profiles in the app. With the database, this browser keeps a copy only so that the
 * next visit opens with the right names and photos; without it (demo), this is where they live.
 */
const KEY = 'tn1-perfis-artistas';
let profiles: ArtistProfile[] = [];
const listeners = new Set<() => void>();

const show = (next: ArtistProfile[]) => {
  profiles = next;
  setArtistProfiles(next);
  listeners.forEach((tell) => tell());
};
const keep = (next: ArtistProfile[]) => localStorage.setItem(KEY, JSON.stringify(next));

try {
  show(JSON.parse(localStorage.getItem(KEY) ?? '[]'));
} catch {
  /* no copy, or one that cannot be read: the app opens with what it knows */
}

/** Whoever draws names or photos by hand (the map) listens here; the rest is drawn again by the App. */
export const useArtistProfiles = (): ArtistProfile[] =>
  useSyncExternalStore(
    (tell) => {
      listeners.add(tell);
      return () => listeners.delete(tell);
    },
    () => profiles
  );

export async function loadArtistProfiles(): Promise<void> {
  if (!db) return;
  const next = await cloudListProfiles(db);
  if (JSON.stringify(next) === JSON.stringify(profiles)) return;
  show(next);
  try {
    keep(next);
  } catch {
    /* no room in this browser: it is only a copy */
  }
}

export async function saveArtistProfile(profile: ArtistProfile): Promise<void> {
  const next = [...profiles.filter((p) => p.artistName !== profile.artistName), profile];
  if (db) {
    await cloudSaveProfile(db, profile);
    try {
      keep(next);
    } catch {
      /* only a copy */
    }
  } else keep(next);
  show(next);
}
