/**
 * Local store for the CD app, in the browser's IndexedDB (no backend yet).
 *
 * Albums, files (cover, booklet, audio), codes and the shelf all live on this
 * device. That is enough to test the whole flow at home: register an album,
 * generate the codes of a pressing, redeem one, listen.
 *
 * When the database is connected, the same functions move to Firebase:
 * albums and codes in Firestore, files in Storage, and redeeming in a single
 * server-side transaction (a code can only go from free to used once).
 */
import { generateUniqueCodes, parseCode } from './codes';
import type { CdAlbum, CopyCode, RedeemResult, ShelfItem } from './types';

const DB_NAME = 'tn1-cd';
const DB_VERSION = 1;
const BLOBS = 'blobs';
const ALBUMS = 'albums';
const CODES = 'codes';
const SHELF = 'shelf';

let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(BLOBS)) db.createObjectStore(BLOBS);
        if (!db.objectStoreNames.contains(ALBUMS)) db.createObjectStore(ALBUMS, { keyPath: 'id' });
        if (!db.objectStoreNames.contains(CODES)) {
          db.createObjectStore(CODES, { keyPath: 'code' }).createIndex('albumId', 'albumId');
        }
        if (!db.objectStoreNames.contains(SHELF)) db.createObjectStore(SHELF, { keyPath: 'albumId' });
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  return dbPromise;
}

function done(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error ?? new Error('Operação cancelada'));
  });
}

function result<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export function newId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

/** Asks the browser not to clear the store when space runs low (albums are big). */
export async function askPersistentStorage(): Promise<void> {
  try {
    if (navigator.storage?.persist && !(await navigator.storage.persisted())) await navigator.storage.persist();
  } catch {
    // Not supported: the store still works, it just may be cleared under pressure.
  }
}

// Files ------------------------------------------------------------------

export async function putBlob(file: Blob): Promise<string> {
  const db = await openDb();
  const id = newId('f');
  const tx = db.transaction(BLOBS, 'readwrite');
  tx.objectStore(BLOBS).put(file, id);
  await done(tx);
  return id;
}

export async function getBlob(id: string): Promise<Blob | undefined> {
  const db = await openDb();
  return result(db.transaction(BLOBS).objectStore(BLOBS).get(id));
}

export async function deleteBlobs(ids: string[]): Promise<void> {
  if (ids.length === 0) return;
  const db = await openDb();
  const tx = db.transaction(BLOBS, 'readwrite');
  ids.forEach((id) => tx.objectStore(BLOBS).delete(id));
  await done(tx);
}

export function blobIdsOf(album: CdAlbum): string[] {
  return [
    ...(album.coverBlobId ? [album.coverBlobId] : []),
    ...album.bookletBlobIds,
    ...album.tracks.flatMap((t) => (t.audioBlobId ? [t.audioBlobId] : [])),
  ];
}

// Albums -----------------------------------------------------------------

export async function listAlbums(): Promise<CdAlbum[]> {
  const db = await openDb();
  const all = await result(db.transaction(ALBUMS).objectStore(ALBUMS).getAll() as IDBRequest<CdAlbum[]>);
  return all.sort((a, b) => b.createdAt - a.createdAt);
}

export async function getAlbum(id: string): Promise<CdAlbum | undefined> {
  const db = await openDb();
  return result(db.transaction(ALBUMS).objectStore(ALBUMS).get(id) as IDBRequest<CdAlbum | undefined>);
}

/** Saves the album and deletes the files the previous version used and this one doesn't. */
export async function saveAlbum(album: CdAlbum): Promise<void> {
  const previous = await getAlbum(album.id);
  const db = await openDb();
  const tx = db.transaction(ALBUMS, 'readwrite');
  tx.objectStore(ALBUMS).put({ ...album, updatedAt: Date.now() });
  await done(tx);
  if (previous) {
    const keep = new Set(blobIdsOf(album));
    await deleteBlobs(blobIdsOf(previous).filter((id) => !keep.has(id)));
  }
}

/** Deletes the album with its files, its codes and its place on the shelf. */
export async function deleteAlbum(id: string): Promise<void> {
  const album = await getAlbum(id);
  if (!album) return;
  const codes = await listCodes(id);
  const db = await openDb();
  const tx = db.transaction([ALBUMS, CODES, SHELF], 'readwrite');
  tx.objectStore(ALBUMS).delete(id);
  tx.objectStore(SHELF).delete(id);
  codes.forEach((c) => tx.objectStore(CODES).delete(c.code));
  await done(tx);
  await deleteBlobs(blobIdsOf(album));
}

// Codes ------------------------------------------------------------------

export async function listCodes(albumId: string): Promise<CopyCode[]> {
  const db = await openDb();
  const index = db.transaction(CODES).objectStore(CODES).index('albumId');
  const codes = await result(index.getAll(albumId) as IDBRequest<CopyCode[]>);
  return codes.sort((a, b) => a.batch - b.batch || a.copy - b.copy);
}

/** Creates a new pressing of `count` copies, each with its own code. */
export async function createPressing(albumId: string, count: number): Promise<CopyCode[]> {
  const db = await openDb();
  const allKeys = await result(db.transaction(CODES).objectStore(CODES).getAllKeys() as IDBRequest<string[]>);
  const existing = await listCodes(albumId);
  const batch = existing.reduce((max, c) => Math.max(max, c.batch), 0) + 1;
  const now = Date.now();
  const codes: CopyCode[] = generateUniqueCodes(count, new Set(allKeys)).map((code, i) => ({
    code,
    albumId,
    batch,
    copy: i + 1,
    of: count,
    createdAt: now,
  }));
  const tx = db.transaction(CODES, 'readwrite');
  codes.forEach((c) => tx.objectStore(CODES).add(c));
  await done(tx);
  return codes;
}

/** Deletes a whole pressing (only allowed while none of its codes was used). */
export async function deletePressing(albumId: string, batch: number): Promise<void> {
  const codes = (await listCodes(albumId)).filter((c) => c.batch === batch);
  if (codes.some((c) => c.redeemedAt)) throw new Error('Essa tiragem já tem códigos usados.');
  const db = await openDb();
  const tx = db.transaction(CODES, 'readwrite');
  codes.forEach((c) => tx.objectStore(CODES).delete(c.code));
  await done(tx);
}

/**
 * Redeems a code: checks it, marks it as used and puts the album on the shelf,
 * all in one transaction so the same code can't be used twice.
 * If the album is already on the shelf the code is NOT used up, so it can still
 * be given to someone else.
 */
export async function redeemCode(input: string): Promise<RedeemResult> {
  const code = parseCode(input);
  if (!code) return { ok: false, reason: 'formato' };
  const db = await openDb();
  const tx = db.transaction([CODES, SHELF, ALBUMS], 'readwrite');
  const codes = tx.objectStore(CODES);
  const shelf = tx.objectStore(SHELF);

  const copy = (await result(codes.get(code))) as CopyCode | undefined;
  if (!copy) {
    await done(tx);
    return { ok: false, reason: 'nao_existe' };
  }
  const album = (await result(tx.objectStore(ALBUMS).get(copy.albumId))) as CdAlbum | undefined;
  if (!album) {
    await done(tx);
    return { ok: false, reason: 'nao_existe' };
  }
  if (copy.redeemedAt) {
    await done(tx);
    return { ok: false, reason: 'usado', album };
  }
  const owned = (await result(shelf.get(copy.albumId))) as ShelfItem | undefined;
  if (owned) {
    await done(tx);
    return { ok: false, reason: 'ja_tem', album };
  }

  const now = Date.now();
  const item: ShelfItem = { albumId: copy.albumId, code, batch: copy.batch, copy: copy.copy, of: copy.of, redeemedAt: now };
  codes.put({ ...copy, redeemedAt: now });
  shelf.put(item);
  await done(tx);
  return { ok: true, album, item };
}

/** For testing: frees a used code again and takes the album off this device's shelf. */
export async function undoRedeem(code: string): Promise<void> {
  const db = await openDb();
  const tx = db.transaction([CODES, SHELF], 'readwrite');
  const copy = (await result(tx.objectStore(CODES).get(code))) as CopyCode | undefined;
  if (copy) {
    const { redeemedAt: _used, ...free } = copy;
    tx.objectStore(CODES).put(free);
    const item = (await result(tx.objectStore(SHELF).get(copy.albumId))) as ShelfItem | undefined;
    if (item?.code === code) tx.objectStore(SHELF).delete(copy.albumId);
  }
  await done(tx);
}

// Shelf ------------------------------------------------------------------

export async function listShelf(): Promise<ShelfItem[]> {
  const db = await openDb();
  const items = await result(db.transaction(SHELF).objectStore(SHELF).getAll() as IDBRequest<ShelfItem[]>);
  return items.sort((a, b) => b.redeemedAt - a.redeemedAt);
}
