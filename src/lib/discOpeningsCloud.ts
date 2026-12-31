import { collection, doc, getDoc, getDocs, setDoc, type Firestore } from 'firebase/firestore';
import type { SavedOpening } from './discOpenings';

/**
 * Which songs of each disc anyone can hear, in the real database: `discOpen/{disc}`. Everyone reads it;
 * firestore.rules lets only the disc's artist and the team write it, and opens the songs by it.
 */
export async function cloudListOpenings(db: Firestore): Promise<SavedOpening[]> {
  return (await getDocs(collection(db, 'discOpen'))).docs.map((d) => d.data() as SavedOpening);
}

export async function cloudHasOpening(db: Firestore, projectId: string): Promise<boolean> {
  return (await getDoc(doc(db, 'discOpen', projectId))).exists();
}

export async function cloudSaveOpening(db: Firestore, opening: SavedOpening): Promise<void> {
  await setDoc(doc(db, 'discOpen', opening.projectId), opening);
}
