import { collection, deleteDoc, doc, getDocs, setDoc, type Firestore } from 'firebase/firestore';
import type { ArtistProfile } from '../data/artists';
import { artistId } from '../types/artistDrops';

/**
 * What each artist wrote about themselves, in the real database: `artistProfiles/{artist}`. Everyone
 * reads it; firestore.rules lets only the artist's own account (`sellers/{email}`) and the team write it.
 */
const profileRef = (db: Firestore, artistName: string) => doc(db, 'artistProfiles', artistId(artistName));

export async function cloudListProfiles(db: Firestore): Promise<ArtistProfile[]> {
  return (await getDocs(collection(db, 'artistProfiles'))).docs.map((d) => d.data() as ArtistProfile);
}

export async function cloudSaveProfile(db: Firestore, profile: ArtistProfile): Promise<void> {
  await setDoc(profileRef(db, profile.artistName), profile);
}

export async function cloudDeleteProfile(db: Firestore, artistName: string): Promise<void> {
  await deleteDoc(profileRef(db, artistName));
}
