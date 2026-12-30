import { useEffect, useState } from 'react';
import { OPEN_TEST } from '../config/phase';
import type { MusicProject } from '../types/music';
import { db } from './firebase';
import { cloudListSongs, cloudReadSong } from './songsCloud';

/** Song address that means "in the database": `tn1-song:<disc>/<track>` */
const PREFIX = 'tn1-song:';
/** Songs already heard stay on the phone, so they are not downloaded again */
const CACHE = 'tn1-songs';

/** The disc as its owner hears it: once the test phase is over, its songs come from the database. */
export function withOwnedSongs(disc: MusicProject, owned: boolean): MusicProject {
  if (OPEN_TEST || !owned || !db || !disc.player) return disc;
  return { ...disc, tracks: disc.tracks.map((t) => ({ ...t, audio: `${PREFIX}${disc.id}/${t.trackNumber}` })) };
}

const loaded = new Map<string, Promise<string>>();

async function download(address: string): Promise<string> {
  const [projectId, track] = address.slice(PREFIX.length).split('/');
  const song = (await cloudListSongs(db!, projectId))[track];
  if (!song) throw new Error('missing-song');
  const cache = 'caches' in window ? await caches.open(CACHE) : null;
  const key = `/${CACHE}/${projectId}/${track}/${song.at}`;
  const kept = await cache?.match(key);
  const file = kept ? await kept.blob() : await cloudReadSong(db!, projectId, Number(track), song);
  // A full phone still plays
  if (!kept) await cache?.put(key, new Response(file)).catch(() => {});
  return URL.createObjectURL(file);
}

/** Gets a song ready to play. A file's own address is ready as it is. */
export function prepareSong(address: string): Promise<string> {
  if (!address.startsWith(PREFIX)) return Promise.resolve(address);
  let song = loaded.get(address);
  if (!song) {
    song = download(address).catch((err) => {
      loaded.delete(address);
      throw err;
    });
    loaded.set(address, song);
  }
  return song;
}

/** The address the <audio> can play; undefined while it loads or until `wanted`. A new `attempt` tries again. */
export function useSong(address: string, wanted: boolean, attempt: number, onError: () => void): string | undefined {
  const direct = !address.startsWith(PREFIX);
  const [ready, setReady] = useState<{ address: string; url: string } | null>(null);
  useEffect(() => {
    if (direct || !wanted) return;
    let current = true;
    prepareSong(address)
      .then((url) => current && setReady({ address, url }))
      .catch(() => current && onError());
    return () => {
      current = false;
    };
  }, [address, direct, wanted, attempt]);
  if (direct) return address;
  return ready?.address === address ? ready.url : undefined;
}

/** Signing out takes the songs off this phone. */
export async function forgetSongs(): Promise<void> {
  for (const song of loaded.values()) song.then((url) => URL.revokeObjectURL(url)).catch(() => {});
  loaded.clear();
  if ('caches' in window) await caches.delete(CACHE);
}
