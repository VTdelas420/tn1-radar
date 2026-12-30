import type { ArtistDrop } from '../types/artistDrops';

/**
 * What artists leave on the map, kept in this browser with its pictures (demo only).
 * The real database is still to come: there, firestore.rules must refuse to send a point
 * to an account without a disc by that artist. Hiding it on the screen is not enough.
 */

export interface DropFiles {
  photo?: File;
  artistPhoto?: File;
}

interface StoredDrop {
  id: string;
  drop: ArtistDrop;
  photo?: Blob;
  artistPhoto?: Blob;
}

const DB_NAME = 'tn1-radar-drops';
const DROPS = 'drops';

let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => req.result.createObjectStore(DROPS, { keyPath: 'id' });
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => {
        dbPromise = null;
        reject(req.error);
      };
    });
  }
  return dbPromise;
}

/** Gives the pictures a fresh address (blob: addresses die with the page) */
function withPictures({ drop, photo, artistPhoto }: StoredDrop): ArtistDrop {
  return {
    ...drop,
    photoUrl: photo && URL.createObjectURL(photo),
    artistPhoto: artistPhoto && URL.createObjectURL(artistPhoto),
  };
}

async function readAll(): Promise<StoredDrop[]> {
  const db = await openDb();
  const req = db.transaction(DROPS).objectStore(DROPS).getAll();
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result as StoredDrop[]);
    req.onerror = () => reject(req.error);
  });
}

async function write(run: (store: IDBObjectStore) => void): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(DROPS, 'readwrite');
  run(tx.objectStore(DROPS));
  await new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

export async function loadDrops(): Promise<ArtistDrop[]> {
  return (await readAll()).map(withPictures).sort((a, b) => b.createdAt - a.createdAt);
}

/** Saves a point and returns it with the addresses of its pictures. */
export async function saveDrop(drop: ArtistDrop, files: DropFiles): Promise<ArtistDrop> {
  const { photoUrl: _photo, artistPhoto: _artistPhoto, ...facts } = drop;
  const stored: StoredDrop = { id: drop.id, drop: facts, photo: files.photo, artistPhoto: files.artistPhoto };
  await write((store) => store.put(stored));
  return withPictures(stored);
}

export function deleteDrop(id: string): Promise<void> {
  return write((store) => store.delete(id));
}
