import { collection, deleteDoc, doc, getDoc, getDocs, setDoc, type Firestore } from 'firebase/firestore';

/**
 * Artists who sell their CDs in person. The team links the artist's Google e-mail to the name on
 * the disc (`sellers/{email}`), and firestore.rules lets that account sell only that artist's discs.
 */
export interface SellerLink {
  email: string;
  artistName: string;
  addedAt: number;
}

export const cleanEmail = (text: string): string | null => {
  const email = text.trim().toLowerCase();
  return /^[^\s@/]+@[^\s@/]+\.[^\s@/]+$/.test(email) ? email : null;
};

export async function cloudFindSeller(db: Firestore, email: string): Promise<SellerLink | null> {
  return ((await getDoc(doc(db, 'sellers', email.toLowerCase()))).data() as SellerLink | undefined) ?? null;
}

export async function cloudListSellers(db: Firestore): Promise<SellerLink[]> {
  return (await getDocs(collection(db, 'sellers'))).docs.map((d) => d.data() as SellerLink);
}

export async function cloudAddSeller(db: Firestore, email: string, artistName: string): Promise<void> {
  await setDoc(doc(db, 'sellers', email), { email, artistName, addedAt: Date.now() } satisfies SellerLink);
}

export async function cloudRemoveSeller(db: Firestore, email: string): Promise<void> {
  await deleteDoc(doc(db, 'sellers', email));
}
