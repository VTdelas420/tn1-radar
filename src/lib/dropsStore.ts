import { useEffect, useState } from 'react';
import { OPEN_TEST } from '../config/phase';
import { isPlaceMusic, type ArtistDrop, type PlaceMusic } from '../types/artistDrops';
import type { MusicProject } from '../types/music';
import type { OwnedCd } from './cdStore';
import {
  cloudArtistsWithMusic,
  cloudDecideDrop,
  cloudListDrops,
  cloudListRedeemed,
  cloudMarkArtists,
  cloudReadDropFile,
  cloudRedeemMusic,
  cloudSaveDrop,
  cloudTakeBack,
  type MusicFiles,
} from './dropsCloud';
import { db as cloud, ensureSignedIn } from './firebase';
import { keptFile } from './keptFiles';

/**
 * What the artists send to who has their discs. With the database on, it is there (dropsCloud.ts) and
 * the rules decide who reads it. Without it (demo) it stays in this browser, as below.
 */
export interface DropsView {
  /** What is out and this person can see */
  drops: ArtistDrop[];
  /** Artists with music in the city, for the promise under their discs */
  withMusic: string[];
  /** Music this person already got, also when it left the map */
  redeemed: PlaceMusic[];
}

export const NO_DROPS: DropsView = { drops: [], withMusic: [], redeemed: [] };

interface Viewer {
  /** Every artist with a disc in the app */
  artists: string[];
  owned: OwnedCd[];
  /** The artist of this account: they also see their own */
  artist?: string;
  /** The team sees everything, to take down what is wrong */
  isTeam: boolean;
}

interface LocalDrop {
  id: string;
  drop: ArtistDrop;
  files?: MusicFiles;
}

let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  dbPromise ??= new Promise((resolve, reject) => {
    const req = indexedDB.open('tn1-artistas', 1);
    req.onupgradeneeded = () => {
      req.result.createObjectStore('drops', { keyPath: 'id' });
      req.result.createObjectStore('redeemed', { keyPath: 'id' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => {
      dbPromise = null;
      reject(req.error);
    };
  });
  return dbPromise;
}

async function local<T>(store: 'drops' | 'redeemed', mode: IDBTransactionMode, run: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const tx = (await openDb()).transaction(store, mode);
  const req = run(tx.objectStore(store));
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve(req.result);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}
const localDrop = (id: string) => local<LocalDrop | undefined>('drops', 'readonly', (s) => s.get(id));
const localDrops = async () =>
  (await local<LocalDrop[]>('drops', 'readonly', (s) => s.getAll()))
    .map((d) => d.drop)
    // A browser that tried the app before may still keep a clip, which no longer exists
    .filter((d) => d.kind === 'note' || isPlaceMusic(d))
    .sort((a, b) => b.createdAt - a.createdAt);
const localChange = async (drop: ArtistDrop, status: ArtistDrop['status']) => {
  const kept = await localDrop(drop.id);
  if (kept) await local('drops', 'readwrite', (s) => s.put({ ...kept, drop: { ...kept.drop, status } }));
};

export async function loadDrops({ artists, owned, artist, isTeam }: Viewer): Promise<DropsView> {
  const mine = new Set(owned.map((cd) => cd.artistName));
  const readable = artists.filter((name) => OPEN_TEST || isTeam || name === artist || mine.has(name));
  if (!cloud) {
    const all = await localDrops();
    const live = all.filter((d) => d.status === 'live');
    const got = (await local<{ id: string }[]>('redeemed', 'readonly', (s) => s.getAll())).map((r) => r.id);
    return {
      drops: live.filter((d) => readable.includes(d.artistName)),
      withMusic: [...new Set(live.filter(isPlaceMusic).map((d) => d.artistName))],
      redeemed: all.filter(isPlaceMusic).filter((d) => got.includes(d.id) && d.status !== 'hidden'),
    };
  }
  const uid = await ensureSignedIn();
  if (uid) await cloudMarkArtists(cloud, uid, owned);
  const [withMusic, lists, redeemed] = await Promise.all([
    cloudArtistsWithMusic(cloud),
    // Without an account, only what is open to everyone
    Promise.all((uid || OPEN_TEST ? readable : []).map((name) => cloudListDrops(cloud!, name))),
    uid ? cloudListRedeemed(cloud, uid) : [],
  ]);
  return { drops: lists.flat(), withMusic, redeemed };
}

/** Everything these artists sent, in any state: for their own screen and for the team's. */
export async function listSent(artists: string[]): Promise<ArtistDrop[]> {
  if (cloud) return (await Promise.all(artists.map((name) => cloudListDrops(cloud!, name, true)))).flat();
  return (await localDrops()).filter((d) => artists.includes(d.artistName));
}

export async function saveDrop(drop: ArtistDrop, files?: MusicFiles, onSong?: (sent: number) => void): Promise<void> {
  if (cloud) return cloudSaveDrop(cloud, drop, files, onSong);
  if (drop.kind === 'note')
    for (const d of await localDrops())
      if (d.kind === 'note' && d.projectId === drop.projectId) await local('drops', 'readwrite', (s) => s.delete(d.id));
  await local('drops', 'readwrite', (s) => s.put({ id: drop.id, drop, files } satisfies LocalDrop));
}

/** The artist takes it back. Music that was on the map stays for who already got it. */
export async function takeBack(drop: ArtistDrop): Promise<void> {
  if (cloud) return cloudTakeBack(cloud, drop);
  if (isPlaceMusic(drop) && drop.status === 'live') return localChange(drop, 'off');
  await local('drops', 'readwrite', (s) => s.delete(drop.id));
}

/** The team says yes or no. */
export async function decideDrop(drop: ArtistDrop, status: 'live' | 'hidden'): Promise<void> {
  if (cloud) return cloudDecideDrop(cloud, drop, status);
  await localChange(drop, status);
}

/** The person is in the place: the music is theirs from now on. */
export async function redeemMusic(drop: PlaceMusic): Promise<void> {
  if (!cloud) {
    await local('redeemed', 'readwrite', (s) => s.put({ id: drop.id }));
    return;
  }
  const uid = await ensureSignedIn();
  if (!uid) throw new Error('signed-out');
  await cloudRedeemMusic(cloud, uid, drop);
}

/** Song address that means "music left in a place" */
export const PLACE_PREFIX = 'tn1-place:';
export const placeSongAddress = (drop: PlaceMusic, index: number): string => {
  const { parts, type } = drop.songs[index];
  return PLACE_PREFIX + [drop.artistName, drop.id, index, parts, type].map(encodeURIComponent).join('/');
};

export async function readPlaceSong(address: string): Promise<Blob> {
  const [artistName, id, index, parts, type] = address.slice(PLACE_PREFIX.length).split('/').map(decodeURIComponent);
  if (cloud) {
    const song = { index: Number(index), parts: Number(parts), type };
    return keptFile(`place/${id}/${index}`, () => cloudReadDropFile(cloud!, { id, artistName }, song));
  }
  const file = (await localDrop(id))?.files?.songs[Number(index)];
  if (!file) throw new Error('missing-song');
  return file;
}

export interface PlaceCovers {
  cover: string;
  back?: string;
}

const pictures = new Map<string, Promise<string>>();
function pictureAddress(drop: PlaceMusic, which: 'cover' | 'back'): Promise<string> {
  const key = `place/${drop.id}/${which}`;
  let picture = pictures.get(key);
  if (!picture) {
    const read = cloud ? keptFile(key, () => cloudReadDropFile(cloud!, drop, which)) : localDrop(drop.id).then((d) => d!.files![which]!);
    picture = read.then((file) => URL.createObjectURL(file));
    picture.catch(() => pictures.delete(key));
    pictures.set(key, picture);
  }
  return picture;
}

/** The covers of music left in places, by its id, as they arrive. `withBack`: only for who can open the music. */
export function usePlaceCovers(drops: PlaceMusic[], withBack = false): Record<string, PlaceCovers> {
  const [ready, setReady] = useState<Record<string, PlaceCovers>>({});
  useEffect(() => {
    let current = true;
    for (const drop of drops)
      Promise.all([
        pictureAddress(drop, 'cover'),
        // Without its back, the music still opens
        withBack && drop.hasBack ? pictureAddress(drop, 'back').catch(() => undefined) : undefined,
      ])
        .then(([cover, back]) => current && setReady((all) => ({ ...all, [drop.id]: { cover, back } })))
        .catch((err) => console.error('Falha ao abrir a capa:', err));
    return () => {
      current = false;
    };
  }, [drops.map((d) => d.id).join()]);
  return ready;
}

export const placeDiscId = (dropId: string): string => `lugar-${dropId}`;

/** Music got in a place, as one more disc of the library: its own covers, its own songs. */
export const placeDisc = (drop: PlaceMusic, { cover, back }: PlaceCovers): MusicProject => ({
  id: placeDiscId(drop.id),
  title: drop.title,
  slug: '',
  artistName: drop.artistName,
  artistHandle: '',
  releaseDate: '',
  genre: '',
  subgenre: '',
  city: drop.city,
  state: drop.state,
  country: 'Brasil',
  coordinates: drop.coordinates,
  coverArt: cover,
  artwork: back ? { backCover: back } : undefined,
  accentColor: '#1a2fcb',
  pricingModel: 'free',
  priceBrl: 0,
  catalogNumber: '',
  description: drop.text ?? '',
  linerNotes: '',
  tags: [],
  tracks: drop.songs.map((song, i) => ({
    id: `${drop.id}-${i}`,
    title: song.title,
    durationSec: song.durationSec,
    trackNumber: i + 1,
    audio: placeSongAddress(drop, i),
  })),
  player: true,
  fromMap: true,
});
