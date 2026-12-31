import { Bytes, doc, getDoc, setDoc, type DocumentSnapshot, type Firestore } from 'firebase/firestore';

/**
 * The songs in the database, in pieces, because a document holds up to 1 MB and the file storage
 * is a paid service. firestore.rules only opens them to who has the disc in the account, and the ones its artist left open to anyone.
 * `discSongs/{disc}` says how many pieces each song has; they are in its `parts`.
 */
const PIECE = 900_000;

export interface StoredSong {
  parts: number;
  /** When it was sent: a new file replaces the copy kept on the phones */
  at: number;
}

/** A file cut into pieces that fit in a document. */
export const toPieces = (file: Uint8Array): Bytes[] =>
  Array.from({ length: Math.ceil(file.length / PIECE) }, (_, i) => Bytes.fromUint8Array(file.slice(i * PIECE, (i + 1) * PIECE)));

/** The file again, from the documents with its pieces in `data`. */
export const joinPieces = (parts: DocumentSnapshot[], type: string): Blob =>
  new Blob(
    parts.map((p) => {
      if (!p.exists()) throw new Error('missing-part');
      return (p.data().data as Bytes).toUint8Array() as Uint8Array<ArrayBuffer>;
    }),
    { type }
  );

/**
 * `tracks`: the light songs. `full`: the ones without compression, only for who has the CD, whatever the artist left open:
 * their pieces' names do not begin with the song's number, which is what the rules look at to open one to everyone.
 */
export type SongKind = 'tracks' | 'full';

const songsRef = (db: Firestore, projectId: string) => doc(db, 'discSongs', projectId);
const partRef = (db: Firestore, projectId: string, kind: SongKind, track: number, at: number, i: number) =>
  doc(db, 'discSongs', projectId, 'parts', `${kind === 'full' ? 'cd-' : ''}${track}-${at}-${i}`);

export async function cloudListSongs(db: Firestore, projectId: string, kind: SongKind = 'tracks'): Promise<Record<string, StoredSong>> {
  return ((await getDoc(songsRef(db, projectId))).data()?.[kind] as Record<string, StoredSong> | undefined) ?? {};
}

export async function cloudSaveSong(db: Firestore, projectId: string, track: number, file: Uint8Array, kind: SongKind = 'tracks'): Promise<void> {
  const pieces = toPieces(file);
  const song: StoredSong = { parts: pieces.length, at: Date.now() };
  for (const [i, data] of pieces.entries()) await setDoc(partRef(db, projectId, kind, track, song.at, i), { data });
  // Only now does the player see it: a half-sent song never plays
  await setDoc(songsRef(db, projectId), { [kind]: { [track]: song } }, { merge: true });
}

export async function cloudReadSong(db: Firestore, projectId: string, track: number, song: StoredSong, kind: SongKind = 'tracks'): Promise<Blob> {
  const parts = await Promise.all(
    Array.from({ length: song.parts }, (_, i) => getDoc(partRef(db, projectId, kind, track, song.at, i)))
  );
  return joinPieces(parts, kind === 'full' ? 'audio/flac' : 'audio/mp4');
}
