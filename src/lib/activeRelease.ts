import { doc, runTransaction, type Firestore } from 'firebase/firestore';
import type { MusicProject } from '../types/music';

/** activeReleases/{uid} = { projectId }: the one release of that artist shown on the map. */
export const ACTIVE_RELEASES = 'activeReleases';
export const PROJECTS = 'projects';

/**
 * Saves a new release as the artist's active one, in one transaction:
 *   1. read the artist's current active release (activeReleases/{uid});
 *   2. archive it (it stays in the database and on the artist page);
 *   3. write the new release as 'active' and point activeReleases/{uid} to it.
 * Firestore retries the transaction if another publish changed the pointer
 * meanwhile, and the security rules reject any write that would leave two
 * active releases, so concurrent publishes end with exactly one active.
 * Returns the id of the release that was archived, if any.
 */
export async function commitActiveRelease(
  db: Firestore,
  uid: string,
  release: MusicProject & { ownerUid: string }
): Promise<string | null> {
  if (release.ownerUid !== uid) throw new Error('A release can only be published by its owner.');
  return runTransaction(db, async (tx) => {
    const pointerRef = doc(db, ACTIVE_RELEASES, uid);
    const pointer = await tx.get(pointerRef);
    const previousId: string | null = pointer.exists() ? (pointer.data().projectId as string) : null;

    let archivedId: string | null = null;
    if (previousId && previousId !== release.id) {
      const previousRef = doc(db, PROJECTS, previousId);
      const previous = await tx.get(previousRef);
      // A previous release deleted by its owner leaves nothing to archive
      if (previous.exists() && previous.data().mapStatus !== 'archived') {
        tx.update(previousRef, { mapStatus: 'archived', archivedAt: Date.now() });
        archivedId = previousId;
      }
    }

    tx.set(doc(db, PROJECTS, release.id), { ...release, mapStatus: 'active' });
    tx.set(pointerRef, { projectId: release.id, updatedAt: Date.now() });
    return archivedId;
  });
}
