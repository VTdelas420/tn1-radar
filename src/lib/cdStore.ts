import type { MusicProject } from '../types/music';
import { generateUniqueCodes, isLocked, parseCode } from '../utils/cdCodes';
import { cloudCreatePressing, cloudDeletePressing, cloudFindCode, cloudHandToArtist, cloudListCodes, cloudListOwned, cloudListWithArtists, cloudRedeem, cloudUndoRedeem } from './cdCloud';
import { db as cloud, ensureSignedIn } from './firebase';

/**
 * CD codes of the releases and the CDs a person has. Each copy has a code that works once.
 *
 * With the database on, everything goes to the person's account (cdCloud.ts). Without it
 * (demo), it stays in this browser (IndexedDB), as below.
 */

export interface CdCopyCode {
  code: string;
  projectId: string;
  /** Kept with the code so a redeem can still name the release */
  projectTitle: string;
  artistName: string;
  /** Pressing number (1st, 2nd…) and the copy within it */
  batch: number;
  copy: number;
  of: number;
  createdAt: number;
  redeemedAt?: number;
  /** Handed to the artist to sell in person: locked until the sale is made in the app */
  withArtist?: boolean;
  /** The sale in person that unlocked it (orders) */
  saleId?: string;
}

/** A CD the person has */
export interface OwnedCd {
  projectId: string;
  projectTitle: string;
  artistName: string;
  code: string;
  batch: number;
  copy: number;
  of: number;
  redeemedAt: number;
}

export type RedeemResult =
  | { ok: true; owned: OwnedCd }
  | { ok: false; reason: 'formato' | 'nao_existe' | 'usado' | 'travado' | 'ja_tem' | 'falha' | 'sem_preco' | 'fora_estoque'; projectId?: string; projectTitle?: string };

const DB_NAME = 'tn1-radar-cd';
const CODES = 'codes';
const OWNED = 'owned';

let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        const codes = db.createObjectStore(CODES, { keyPath: 'code' });
        codes.createIndex('projectId', 'projectId');
        db.createObjectStore(OWNED, { keyPath: 'projectId' });
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => {
        dbPromise = null;
        reject(req.error);
      };
    });
  }
  return dbPromise;
}

function result<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function done(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

/** All codes of a release, by pressing and copy number. */
export async function listCodes(projectId: string): Promise<CdCopyCode[]> {
  if (cloud) return cloudListCodes(cloud, projectId);
  const db = await openDb();
  const list = await result(db.transaction(CODES).objectStore(CODES).index('projectId').getAll(projectId) as IDBRequest<CdCopyCode[]>);
  return list.sort((a, b) => a.batch - b.batch || a.copy - b.copy);
}

/** Every copy that went to an artist to sell, of all discs, the sold ones included. */
export async function listWithArtists(): Promise<CdCopyCode[]> {
  if (cloud) return cloudListWithArtists(cloud);
  const db = await openDb();
  const list = await result(db.transaction(CODES).objectStore(CODES).getAll() as IDBRequest<CdCopyCode[]>);
  return list.filter((c) => c.withArtist);
}

/** Generates a new pressing (one code per CD) for a release. */
export async function createPressing(project: Pick<MusicProject, 'id' | 'title' | 'artistName'>, count: number): Promise<CdCopyCode[]> {
  if (cloud) return cloudCreatePressing(cloud, project, count);
  const db = await openDb();
  const existing = await result(db.transaction(CODES).objectStore(CODES).getAllKeys() as IDBRequest<string[]>);
  const mine = await listCodes(project.id);
  const batch = mine.reduce((max, c) => Math.max(max, c.batch), 0) + 1;
  const now = Date.now();
  const codes = generateUniqueCodes(count, new Set(existing)).map(
    (code, i): CdCopyCode => ({
      code,
      projectId: project.id,
      projectTitle: project.title,
      artistName: project.artistName,
      batch,
      copy: i + 1,
      of: count,
      createdAt: now,
    })
  );
  const tx = db.transaction(CODES, 'readwrite');
  const store = tx.objectStore(CODES);
  codes.forEach((c) => store.add(c));
  await done(tx);
  return codes;
}

/** Deletes a pressing, only while none of its codes was used, sold or is with the artist. */
export async function deletePressing(projectId: string, batch: number): Promise<boolean> {
  const list = (await listCodes(projectId)).filter((c) => c.batch === batch);
  if (list.some((c) => c.redeemedAt || c.saleId || c.withArtist)) return false;
  if (cloud) return cloudDeletePressing(cloud, projectId, batch);
  const db = await openDb();
  const tx = db.transaction(CODES, 'readwrite');
  list.forEach((c) => tx.objectStore(CODES).delete(c.code));
  await done(tx);
  return true;
}

/** One copy by its code, or null. */
export async function findCode(code: string): Promise<CdCopyCode | null> {
  if (cloud) {
    await ensureSignedIn();
    return cloudFindCode(cloud, code);
  }
  const db = await openDb();
  return (await result(db.transaction(CODES).objectStore(CODES).get(code) as IDBRequest<CdCopyCode | undefined>)) ?? null;
}

/** The team gives copies to the artist to sell (locked), or takes them back. Used and sold copies stay as they are. */
export async function handToArtist(copies: CdCopyCode[], withArtist: boolean): Promise<void> {
  const free = copies.filter((c) => !c.redeemedAt && !c.saleId);
  if (cloud) return cloudHandToArtist(cloud, free, withArtist);
  const db = await openDb();
  const tx = db.transaction(CODES, 'readwrite');
  free.forEach((c) => tx.objectStore(CODES).put({ ...c, withArtist }));
  await done(tx);
}

/** Without the database: the sale unlocks the copy, or locks it again when undone. */
export async function setLocalSale(code: string, saleId: string | undefined): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(CODES, 'readwrite');
  const found = (await result(tx.objectStore(CODES).get(code))) as CdCopyCode | undefined;
  if (found && !found.redeemedAt) tx.objectStore(CODES).put({ ...found, saleId });
  await done(tx);
}

/**
 * Redeems what was typed or scanned (the code or the QR link). A used code is
 * refused; if this browser already has the CD, the code is not spent, so it
 * can still go to someone else.
 */
export async function redeemCode(input: string): Promise<RedeemResult> {
  const code = parseCode(input);
  if (!code) return { ok: false, reason: 'formato' };
  if (cloud) {
    const uid = await ensureSignedIn();
    if (!uid) return { ok: false, reason: 'falha' };
    return cloudRedeem(cloud, uid, code);
  }
  const db = await openDb();
  const tx = db.transaction([CODES, OWNED], 'readwrite');
  const codes = tx.objectStore(CODES);
  const owned = tx.objectStore(OWNED);
  const found = (await result(codes.get(code))) as CdCopyCode | undefined;
  if (!found) {
    tx.abort();
    return { ok: false, reason: 'nao_existe' };
  }
  const info = { projectId: found.projectId, projectTitle: found.projectTitle };
  if (found.redeemedAt) {
    tx.abort();
    return { ok: false, reason: 'usado', ...info };
  }
  if (await result(owned.get(found.projectId))) {
    tx.abort();
    return { ok: false, reason: 'ja_tem', ...info };
  }
  if (isLocked(found)) {
    tx.abort();
    return { ok: false, reason: 'travado', ...info };
  }
  const now = Date.now();
  const mine: OwnedCd = {
    projectId: found.projectId,
    projectTitle: found.projectTitle,
    artistName: found.artistName,
    code,
    batch: found.batch,
    copy: found.copy,
    of: found.of,
    redeemedAt: now,
  };
  codes.put({ ...found, redeemedAt: now });
  owned.put(mine);
  await done(tx);
  return { ok: true, owned: mine };
}

/** Only for testing: frees a used code again and takes the CD out of this browser. */
export async function undoRedeem(code: string): Promise<void> {
  if (cloud) return cloudUndoRedeem(cloud, code);
  const db = await openDb();
  const tx = db.transaction([CODES, OWNED], 'readwrite');
  const found = (await result(tx.objectStore(CODES).get(code))) as CdCopyCode | undefined;
  if (found) {
    const { redeemedAt: _used, ...free } = found;
    tx.objectStore(CODES).put(free);
    const mine = (await result(tx.objectStore(OWNED).get(found.projectId))) as OwnedCd | undefined;
    if (mine?.code === code) tx.objectStore(OWNED).delete(found.projectId);
  }
  await done(tx);
}

/** CDs of the signed-in account (or of this browser, without the database), newest first. */
export async function listOwned(): Promise<OwnedCd[]> {
  if (cloud) {
    const uid = await ensureSignedIn();
    return uid ? cloudListOwned(cloud, uid) : [];
  }
  const db = await openDb();
  const list = await result(db.transaction(OWNED).objectStore(OWNED).getAll() as IDBRequest<OwnedCd[]>);
  return list.sort((a, b) => b.redeemedAt - a.redeemedAt);
}
