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
const ready = new Map<string, string>();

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
    const mine = song;
    song.then((url) => loaded.get(address) === mine && ready.set(address, url)).catch(() => {});
  }
  return song;
}

/** The address the <audio> can play right now, without waiting; undefined while the song still has to come */
export const readySong = (address: string): string | undefined => (isStored(address) ? ready.get(address) : address);

/** Signing out takes the songs off this phone. */
export async function forgetSongs(): Promise<void> {
  for (const song of loaded.values()) song.then((url) => URL.revokeObjectURL(url)).catch(() => {});
  loaded.clear();
  ready.clear();
  await forgetFiles();
}
