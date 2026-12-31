import { OPEN_TEST } from '../config/phase';
import type { MusicProject, Track } from '../types/music';
import { firstOpening, isOpenSong } from '../utils/openSongs';
import { bestInTime } from '../utils/soonest';
import { isOpeningSaved } from './discOpenings';
import { PLACE_PREFIX, readPlaceSong } from './dropsStore';
import { db } from './firebase';
import { forgetFiles, keptFile } from './keptFiles';
import { cloudListSongs, cloudReadSong } from './songsCloud';

/** Song address that means "in the database": `tn1-song:<disc>/<track>`, and with `/cd` at the end, the one without compression */
const PREFIX = 'tn1-song:';
/** Not a file's own address: the song has to be read first */
const isStored = (address: string) => address.startsWith(PREFIX) || address.startsWith(PLACE_PREFIX);

/**
 * The disc with the songs this person can hear: all of them for who has it, and for the others the ones the artist
 * left open; without compression, only for who has it. Once the test phase is over they come from the database, which opens nothing before that choice is there.
 */
export function withSongs(disc: MusicProject, owned: boolean): MusicProject {
  if (!owned && disc.tracks.some((t) => t.full)) disc = { ...disc, tracks: disc.tracks.map((t) => ({ ...t, full: undefined })) };
  if (OPEN_TEST || !db || !disc.player || !(owned || isOpeningSaved(disc.id))) return disc;
  const opening = disc.opening ?? firstOpening(disc);
  const hears = (track: number) => owned || isOpenSong(opening, track);
  return {
    ...disc,
    tracks: disc.tracks.map((t) => {
      const audio = `${PREFIX}${disc.id}/${t.trackNumber}`;
      return hears(t.trackNumber) ? { ...t, audio, full: owned ? `${audio}/cd` : undefined } : t;
    }),
  };
}

const loaded = new Map<string, Promise<string>>();
const ready = new Map<string, string>();

async function download(address: string): Promise<string> {
  if (address.startsWith(PLACE_PREFIX)) return URL.createObjectURL(await readPlaceSong(address));
  const [projectId, track, cd] = address.slice(PREFIX.length).split('/');
  const kind = cd ? 'full' : 'tracks';
  const song = (await cloudListSongs(db!, projectId, kind))[track];
  if (!song) throw new Error('missing-song');
  return URL.createObjectURL(await keptFile(`${projectId}/${track}/${song.at}`, () => cloudReadSong(db!, projectId, Number(track), song, kind)));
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

/** A song ready for the <audio>, and if it is the one without compression */
export interface Sound {
  url: string;
  full: boolean;
}

/** This device could not play a song without compression: the light ones do until the app opens again */
let refused = false;
export const refuseFull = () => void (refused = true);
/** Not where it does not play, nor for who asked the phone to spend less of the internet */
const wantsFull = (t: Track): t is Track & { full: string } =>
  !!t.full &&
  !refused &&
  !(navigator as { connection?: { saveData?: boolean } }).connection?.saveData &&
  document.createElement('audio').canPlayType('audio/flac') !== '';

/** What can play right now, without waiting: the best this phone already has */
export function readySound(t: Track): Sound | undefined {
  const full = wantsFull(t) && readySong(t.full);
  if (full) return { url: full, full: true };
  const url = readySong(t.audio!);
  return url ? { url, full: false } : undefined;
}

/**
 * Gets the song without compression. It is some four times heavier: with a slow internet, past `patience` (in ms) the
 * light one plays, and the other goes on coming and stays on the phone for the next time.
 */
export function prepareSound(t: Track, patience = 4000): Promise<Sound> {
  const light = () => prepareSong(t.audio!).then((url) => ({ url, full: false }));
  if (!wantsFull(t)) return light();
  return bestInTime(prepareSong(t.full).then((url) => ({ url, full: true })), light, patience);
}

/** Signing out takes the songs off this phone. */
export async function forgetSongs(): Promise<void> {
  for (const song of loaded.values()) song.then((url) => URL.revokeObjectURL(url)).catch(() => {});
  loaded.clear();
  ready.clear();
  await forgetFiles();
}
