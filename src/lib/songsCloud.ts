import { Bytes, doc, getDoc, setDoc, type Firestore } from 'firebase/firestore';

/**
 * The songs in the database, in pieces, because a document holds up to 1 MB and the file storage
 * is a paid service. firestore.rules only opens them to who has the disc in the account.
 * `discSongs/{disc}` says how many pieces each song has; they are in its `parts`.
 */
const PIECE = 900_000;

export interface StoredSong {
  parts: number;
  /** When it was sent: a new file replaces the copy kept on the phones */
  at: number;
}

const songsRef = (db: Firestore, projectId: string) => doc(db, 'discSongs', projectId);
const partRef = (db: Firestore, projectId: string, track: number, at: number, i: number) =>
  doc(db, 'discSongs', projectId, 'parts', `${track}-${at}-${i}`);

export async function cloudListSongs(db: Firestore, projectId: string): Promise<Record<string, StoredSong>> {
  return ((await getDoc(songsRef(db, projectId))).data()?.tracks as Record<string, StoredSong> | undefined) ?? {};
}

export async function cloudSaveSong(db: Firestore, projectId: string, track: number, file: Uint8Array): Promise<void> {
  const song: StoredSong = { parts: Math.ceil(file.length / PIECE), at: Date.now() };
  for (let i = 0; i < song.parts; i++) {
    const data = Bytes.fromUint8Array(file.slice(i * PIECE, (i + 1) * PIECE));
    await setDoc(partRef(db, projectId, track, song.at, i), { data });
  }
  // Only now does the player see it: a half-sent song never plays
  await setDoc(songsRef(db, projectId), { tracks: { [track]: song } }, { merge: true });
}

export async function cloudReadSong(db: Firestore, projectId: string, track: number, song: StoredSong): Promise<Blob> {
  const parts = await Promise.all(
    Array.from({ length: song.parts }, (_, i) => getDoc(partRef(db, projectId, track, song.at, i)))
  );
  return new Blob(
    parts.map((p) => {
      if (!p.exists()) throw new Error('missing-part');
      return (p.data().data as Bytes).toUint8Array() as Uint8Array<ArrayBuffer>;
    }),
    { type: 'audio/mp4' }
  );
}
