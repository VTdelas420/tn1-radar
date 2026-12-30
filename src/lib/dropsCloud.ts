import { collection, doc, getDoc, getDocs, query, setDoc, updateDoc, where, writeBatch, type Firestore } from 'firebase/firestore';
import { artistId, isPlaceMusic, type ArtistDrop, type PlaceMusic } from '../types/artistDrops';
import { discArtistRef } from './cdCloud';
import type { OwnedCd } from './cdStore';
import { joinPieces, toPieces } from './songsCloud';

/**
 * What the artists send to who has their discs, in the real database: `artistMap/{artist}/drops/{id}`,
 * with the covers and the songs in its `parts`. firestore.rules only opens them to who has a disc by
 * that artist (the mark in `users/{uid}/discArtists`), to the artist's own account and to the team;
 * the songs, only to who got them in their place (`users/{uid}/redeemed`).
 */
type Address = Pick<ArtistDrop, 'id' | 'artistName'>;
/** The files of music left in a place */
export interface MusicFiles {
  cover: Blob;
  back?: Blob;
  songs: Blob[];
}

const artistRef = (db: Firestore, artistName: string) => doc(db, 'artistMap', artistId(artistName));
const dropsRef = (db: Firestore, artistName: string) => collection(artistRef(db, artistName), 'drops');
const dropRef = (db: Firestore, drop: Address) => doc(dropsRef(db, drop.artistName), drop.id);
/** `cover`, `back`, or `<song>-<piece>` */
const partRef = (db: Firestore, drop: Address, part: string) => doc(dropRef(db, drop), 'parts', part);
const redeemedRef = (db: Firestore, uid: string) => collection(db, 'users', uid, 'redeemed');
const newestFirst = (a: ArtistDrop, b: ArtistDrop) => b.createdAt - a.createdAt;

/** Artists with music in the city. Public: it is all that who has no disc can know. */
export async function cloudArtistsWithMusic(db: Firestore): Promise<string[]> {
  const snap = await getDocs(query(collection(db, 'artistMap'), where('hasMusic', '==', true)));
  return snap.docs.map((d) => d.data().artistName as string);
}

/** `everything`: also what is waiting, off the map or hidden (the artist's own account and the team). */
export async function cloudListDrops(db: Firestore, artistName: string, everything = false): Promise<ArtistDrop[]> {
  const all = dropsRef(db, artistName);
  const snap = await getDocs(everything ? all : query(all, where('status', '==', 'live')));
  return snap.docs.map((d) => d.data() as ArtistDrop).sort(newestFirst);
}

/** Discs from before this existed get the mark of their artist, with the code that paid for them. */
export async function cloudMarkArtists(db: Firestore, uid: string, owned: OwnedCd[]): Promise<void> {
  if (owned.length === 0) return;
  const marked = new Set((await getDocs(collection(db, 'users', uid, 'discArtists'))).docs.map((d) => d.id));
  const missing = new Map(owned.filter((cd) => !marked.has(artistId(cd.artistName))).map((cd) => [artistId(cd.artistName), cd]));
  await Promise.all([...missing.values()].map(({ artistName, code }) => setDoc(discArtistRef(db, uid, artistName), { artistName, code })));
}

/** The public sign follows what is really there. */
async function refreshSign(db: Firestore, artistName: string): Promise<void> {
  const hasMusic = (await cloudListDrops(db, artistName)).some(isPlaceMusic);
  await setDoc(artistRef(db, artistName), { artistName, hasMusic });
}

/** `onSong`: how many songs are already there, while the files go. */
export async function cloudSaveDrop(db: Firestore, drop: ArtistDrop, files?: MusicFiles, onSong?: (sent: number) => void): Promise<void> {
  let stored = drop;
  if (isPlaceMusic(drop) && files) {
    const songs = [...drop.songs];
    for (const [name, picture] of [['cover', files.cover], ['back', files.back]] as const) {
      if (!picture) continue;
      const [data, more] = toPieces(new Uint8Array(await picture.arrayBuffer()));
      if (more) throw new Error('cover-too-big');
      await setDoc(partRef(db, drop, name), { data });
    }
    // The music only exists after all its files are there
    for (const [n, file] of files.songs.entries()) {
      const pieces = toPieces(new Uint8Array(await file.arrayBuffer()));
      for (const [i, data] of pieces.entries()) await setDoc(partRef(db, drop, `${n}-${i}`), { data });
      songs[n] = { ...songs[n], parts: pieces.length };
      onSong?.(n + 1);
    }
    stored = { ...drop, songs };
  }
  const write = writeBatch(db);
  if (drop.kind === 'note') {
    // A new note takes the place of the one before
    const before = (await cloudListDrops(db, drop.artistName, true)).filter((d) => d.kind === 'note' && d.projectId === drop.projectId);
    before.forEach((d) => write.delete(dropRef(db, d)));
  }
  write.set(dropRef(db, drop), stored);
  await write.commit();
}

/** One of the pictures, or a song by its place in the project. */
export async function cloudReadDropFile(
  db: Firestore,
  drop: Address,
  what: 'cover' | 'back' | { index: number; parts: number; type: string }
): Promise<Blob> {
  const song = typeof what === 'string' ? undefined : what;
  const names = song ? Array.from({ length: song.parts }, (_, i) => `${song.index}-${i}`) : [what as string];
  return joinPieces(await Promise.all(names.map((name) => getDoc(partRef(db, drop, name)))), song?.type ?? 'image/jpeg');
}

/** Erases it with its files. */
export async function cloudDeleteDrop(db: Firestore, drop: ArtistDrop): Promise<void> {
  const write = writeBatch(db);
  if (isPlaceMusic(drop)) {
    write.delete(partRef(db, drop, 'cover'));
    write.delete(partRef(db, drop, 'back'));
    drop.songs.forEach((song, n) => {
      for (let i = 0; i < song.parts; i++) write.delete(partRef(db, drop, `${n}-${i}`));
    });
  }
  write.delete(dropRef(db, drop));
  await write.commit();
  if (isPlaceMusic(drop)) await refreshSign(db, drop.artistName);
}

/** The artist takes it back. Music that was on the map stays for who already got it. */
export async function cloudTakeBack(db: Firestore, drop: ArtistDrop): Promise<void> {
  if (!isPlaceMusic(drop)) return cloudDeleteDrop(db, drop);
  // The team may have said yes after this screen opened: from then on someone may have it
  const now = (await getDoc(dropRef(db, drop))).data()?.status as ArtistDrop['status'] | undefined;
  if (now === 'off') return;
  if (now !== 'live') return cloudDeleteDrop(db, drop);
  await updateDoc(dropRef(db, drop), { status: 'off' });
  await refreshSign(db, drop.artistName);
}

/** Only the team: a yes puts it out; a no, or something wrong, hides it from everyone but the artist. */
export async function cloudDecideDrop(db: Firestore, drop: Address, status: 'live' | 'hidden'): Promise<void> {
  await updateDoc(dropRef(db, drop), { status });
  await refreshSign(db, drop.artistName);
}

/** The music this person got in its place, even when it is no longer on the map. */
export async function cloudListRedeemed(db: Firestore, uid: string): Promise<PlaceMusic[]> {
  const marks = (await getDocs(redeemedRef(db, uid))).docs.map((d) => d.data() as { dropId: string; artistName: string; redeemedAt: number });
  const found = await Promise.all(
    marks
      .sort((a, b) => b.redeemedAt - a.redeemedAt)
      .map(({ dropId, artistName }) =>
        getDoc(dropRef(db, { id: dropId, artistName }))
          .then((snap) => snap.data() as PlaceMusic | undefined)
          // One the team hid, or whose artist left, does not take the others along
          .catch((err) => {
            if (err?.code !== 'permission-denied') throw err;
          })
      )
  );
  return found.flatMap((d) => d ?? []);
}

export async function cloudRedeemMusic(db: Firestore, uid: string, drop: PlaceMusic): Promise<void> {
  await setDoc(doc(redeemedRef(db, uid), drop.id), { dropId: drop.id, artistName: drop.artistName, redeemedAt: Date.now() });
}
