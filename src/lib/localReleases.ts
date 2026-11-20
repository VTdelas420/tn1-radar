import type { MusicProject } from '../types/music';
import type { ReleaseFiles } from './persistence';

/**
 * Releases published without the database (demo build or no Firebase keys),
 * kept in this browser with their cover and audio files so they survive a
 * reload. Each one keeps its own map status; resolveActiveReleases picks the
 * newest active release per artist when they are loaded.
 */

interface StoredRelease {
  id: string;
  project: MusicProject;
  cover?: Blob;
  /** Same order as project.tracks */
  tracks: (Blob | undefined)[];
}

const DB_NAME = 'tn1-radar-local';
const RELEASES = 'releases';

let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => req.result.createObjectStore(RELEASES, { keyPath: 'id' });
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => {
        dbPromise = null;
        reject(req.error);
      };
    });
  }
  return dbPromise;
}

const isBlobUrl = (url?: string) => Boolean(url?.startsWith('blob:'));

/** Saves a release and its files. Temporary blob: addresses are dropped; the files are kept instead. */
export async function saveLocalRelease(project: MusicProject, files: ReleaseFiles): Promise<void> {
  const stored: StoredRelease = {
    id: project.id,
    project: {
      ...project,
      coverArt: isBlobUrl(project.coverArt) ? '' : project.coverArt,
      tracks: project.tracks.map((t) => (isBlobUrl(t.audioUrl) ? { ...t, audioUrl: undefined } : t)),
    },
    cover: files.cover,
    tracks: project.tracks.map((_, i) => files.tracks[i]),
  };
  const db = await openDb();
  const tx = db.transaction(RELEASES, 'readwrite');
  tx.objectStore(RELEASES).put(stored);
  await new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

/** Releases published in this browser, with fresh addresses for their files. */
export async function loadLocalReleases(): Promise<MusicProject[]> {
  const db = await openDb();
  const req = db.transaction(RELEASES).objectStore(RELEASES).getAll();
  const list = await new Promise<StoredRelease[]>((resolve, reject) => {
    req.onsuccess = () => resolve(req.result as StoredRelease[]);
    req.onerror = () => reject(req.error);
  });
  return list
    .map((s) => ({
      ...s.project,
      coverArt: s.cover ? URL.createObjectURL(s.cover) : s.project.coverArt,
      tracks: s.project.tracks.map((t, i) => {
        const file = s.tracks[i];
        return file ? { ...t, audioUrl: URL.createObjectURL(file) } : t;
      }),
    }))
    .sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0));
}
