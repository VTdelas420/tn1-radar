import { useEffect, useState } from 'react';
import { OPEN_TEST } from '../config/phase';
import type { MusicProject } from '../types/music';
import { PLACE_PREFIX, readPlaceSong } from './dropsStore';
import { db } from './firebase';
import { forgetFiles, keptFile } from './keptFiles';
import { cloudListSongs, cloudReadSong } from './songsCloud';

/** Song address that means "in the database": `tn1-song:<disc>/<track>` */
const PREFIX = 'tn1-song:';
/** Not a file's own address: the song has to be read first */
const isStored = (address: string) => address.startsWith(PREFIX) || address.startsWith(PLACE_PREFIX);

/** The disc as its owner hears it: once the test phase is over, its songs come from the database. */
export function withOwnedSongs(disc: MusicProject, owned: boolean): MusicProject {
  if (OPEN_TEST || !owned || !db || !disc.player) return disc;
  return { ...disc, tracks: disc.tracks.map((t) => ({ ...t, audio: `${PREFIX}${disc.id}/${t.trackNumber}` })) };
}

const loaded = new Map<string, Promise<string>>();

async function download(address: string): Promise<string> {
  if (address.startsWith(PLACE_PREFIX)) return URL.createObjectURL(await readPlaceSong(address));
  const [projectId, track] = address.slice(PREFIX.length).split('/');
  const song = (await cloudListSongs(db!, projectId))[track];
  if (!song) throw new Error('missing-song');
  return URL.createObjectURL(await keptFile(`${projectId}/${track}/${song.at}`, () => cloudReadSong(db!, projectId, Number(track), song)));
}

/** Gets a song ready to play. A file's own address is ready as it is. */
export function prepareSong(address: string): Promise<string> {
  if (!isStored(address)) return Promise.resolve(address);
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
  const direct = !isStored(address);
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
  await forgetFiles();
}
