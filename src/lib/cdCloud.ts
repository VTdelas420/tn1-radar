import {
  collection,
  deleteField,
  doc,
  getDoc,
  getDocs,
  query,
  runTransaction,
  where,
  writeBatch,
  type Firestore,
} from 'firebase/firestore';
import type { MusicProject } from '../types/music';
import { artistId } from '../types/artistDrops';
import { generateUniqueCodes, isLocked } from '../utils/cdCodes';
import type { CdCopyCode, OwnedCd, RedeemResult } from './cdStore';

/**
 * CD codes in the real database. `cdCodes/{code}` is only listed by the team; a person's
 * discs are in `users/{uid}/discs/{projectId}`, which only they can read, so signing in on
 * any phone brings them back. firestore.rules makes a code work once: it can only be spent
 * together with the disc it puts in the account.
 */
type StoredCode = CdCopyCode & { redeemedBy?: string };

const codeRef = (db: Firestore, code: string) => doc(db, 'cdCodes', code);
const discRef = (db: Firestore, uid: string, projectId: string) => doc(db, 'users', uid, 'discs', projectId);
/** Says the account has a disc by this artist: it opens what they leave on the map (firestore.rules) */
export const discArtistRef = (db: Firestore, uid: string, artistName: string) =>
  doc(db, 'users', uid, 'discArtists', artistId(artistName));
/** Firestore takes up to 500 writes at a time */
const CHUNK = 450;
const chunks = <T>(list: T[]): T[][] =>
  Array.from({ length: Math.ceil(list.length / CHUNK) }, (_, i) => list.slice(i * CHUNK, (i + 1) * CHUNK));

export async function cloudListCodes(db: Firestore, projectId: string): Promise<CdCopyCode[]> {
  const snap = await getDocs(query(collection(db, 'cdCodes'), where('projectId', '==', projectId)));
  return snap.docs.map((d) => d.data() as StoredCode).sort((a, b) => a.batch - b.batch || a.copy - b.copy);
}

export async function cloudListWithArtists(db: Firestore): Promise<CdCopyCode[]> {
  const snap = await getDocs(query(collection(db, 'cdCodes'), where('withArtist', '==', true)));
  return snap.docs.map((d) => d.data() as StoredCode);
}

export async function cloudCreatePressing(
  db: Firestore,
  project: Pick<MusicProject, 'id' | 'title' | 'artistName'>,
  count: number
): Promise<CdCopyCode[]> {
  const mine = await cloudListCodes(db, project.id);
  const batch = mine.reduce((max, c) => Math.max(max, c.batch), 0) + 1;
  const createdAt = Date.now();
  // A code that already exists would be refused by the rules (12 characters: it won't happen)
  const codes = generateUniqueCodes(count).map(
    (code, i): CdCopyCode => ({
      code,
      projectId: project.id,
      projectTitle: project.title,
      artistName: project.artistName,
      batch,
      copy: i + 1,
      of: count,
      createdAt,
    })
  );
  for (const part of chunks(codes)) {
    const write = writeBatch(db);
    part.forEach((c) => write.set(codeRef(db, c.code), c));
    await write.commit();
  }
  return codes;
}

export async function cloudDeletePressing(db: Firestore, projectId: string, batch: number): Promise<boolean> {
  const list = (await cloudListCodes(db, projectId)).filter((c) => c.batch === batch);
  if (list.some((c) => c.redeemedAt || c.saleId)) return false;
  for (const part of chunks(list)) {
    const write = writeBatch(db);
    part.forEach((c) => write.delete(codeRef(db, c.code)));
    await write.commit();
  }
  return true;
}

export async function cloudFindCode(db: Firestore, code: string): Promise<CdCopyCode | null> {
  return ((await getDoc(codeRef(db, code))).data() as StoredCode | undefined) ?? null;
}

export async function cloudHandToArtist(db: Firestore, copies: CdCopyCode[], withArtist: boolean): Promise<void> {
  for (const part of chunks(copies)) {
    const write = writeBatch(db);
    part.forEach((c) => write.update(codeRef(db, c.code), { withArtist }));
    await write.commit();
  }
}

/** Spends the code and puts the disc in the account, both or neither. */
export async function cloudRedeem(db: Firestore, uid: string, code: string): Promise<RedeemResult> {
  return runTransaction(db, async (tx): Promise<RedeemResult> => {
    const found = (await tx.get(codeRef(db, code))).data() as StoredCode | undefined;
    if (!found) return { ok: false, reason: 'nao_existe' };
    const { projectId, projectTitle, artistName, batch, copy, of } = found;
    // Checked first: scanning one's own CD again should say "you have it", not "used"
    if ((await tx.get(discRef(db, uid, projectId))).exists()) return { ok: false, reason: 'ja_tem', projectId, projectTitle };
    if (found.redeemedBy) return { ok: false, reason: 'usado', projectId, projectTitle };
    if (isLocked(found)) return { ok: false, reason: 'travado', projectId, projectTitle };
    const owned: OwnedCd = { projectId, projectTitle, artistName, code, batch, copy, of, redeemedAt: Date.now() };
    tx.update(codeRef(db, code), { redeemedAt: owned.redeemedAt, redeemedBy: uid });
    tx.set(discRef(db, uid, projectId), owned);
    tx.set(discArtistRef(db, uid, artistName), { artistName, code });
    return { ok: true, owned };
  });
}

/** Only for the team's tests: frees the code and takes the disc out of the account that used it. */
export async function cloudUndoRedeem(db: Firestore, code: string): Promise<void> {
  await runTransaction(db, async (tx) => {
    const found = (await tx.get(codeRef(db, code))).data() as StoredCode | undefined;
    if (!found?.redeemedBy) return;
    tx.delete(discRef(db, found.redeemedBy, found.projectId));
    // Another disc by the same artist brings the mark back when the map opens (dropsCloud.ts)
    tx.delete(discArtistRef(db, found.redeemedBy, found.artistName));
    tx.update(codeRef(db, code), { redeemedAt: deleteField(), redeemedBy: deleteField() });
  });
}

export async function cloudListOwned(db: Firestore, uid: string): Promise<OwnedCd[]> {
  const snap = await getDocs(collection(db, 'users', uid, 'discs'));
  return snap.docs.map((d) => d.data() as OwnedCd).sort((a, b) => b.redeemedAt - a.redeemedAt);
}
