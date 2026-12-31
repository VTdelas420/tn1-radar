import { collection, deleteDoc, doc, getDoc, getDocs, query, setDoc, where, writeBatch, type Firestore } from 'firebase/firestore';
import type { Release, ShopState } from '../types/releases';

/**
 * The shop in the real database: `releases/{id}`, the discs the team added, and `shop/state`, which
 * ones are out. Everyone reads what has been published; only the team reads the rest and writes.
 */
const releaseRef = (db: Firestore, id: string) => doc(db, 'releases', id);
const stateRef = (db: Firestore) => doc(db, 'shop', 'state');

export async function cloudLoadShop(db: Firestore, isTeam: boolean): Promise<ShopState> {
  const all = collection(db, 'releases');
  const [state, releases] = await Promise.all([
    getDoc(stateRef(db)),
    getDocs(isTeam ? all : query(all, where('published', '==', true))),
  ]);
  return { out: (state.data()?.out as string[] | undefined) ?? [], releases: releases.docs.map((d) => d.data() as Release) };
}

export async function cloudSaveRelease(db: Firestore, release: Release): Promise<void> {
  await setDoc(releaseRef(db, release.id), release);
}

export async function cloudDeleteRelease(db: Firestore, id: string): Promise<void> {
  await deleteDoc(releaseRef(db, id));
}

/** `publish`: a release going to the shop for the first time. */
export async function cloudSetOut(db: Firestore, out: string[], publish?: string): Promise<void> {
  const write = writeBatch(db);
  write.set(stateRef(db), { out });
  if (publish) write.update(releaseRef(db, publish), { published: true });
  await write.commit();
}
