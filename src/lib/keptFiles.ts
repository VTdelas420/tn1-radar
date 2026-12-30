/** Songs already heard, and covers, stay on the phone, so they are not downloaded again. */
const CACHE = 'tn1-songs';

export async function keptFile(path: string, read: () => Promise<Blob>): Promise<Blob> {
  const cache = 'caches' in window ? await caches.open(CACHE) : null;
  const key = `/${CACHE}/${path}`;
  const kept = await cache?.match(key);
  if (kept) return kept.blob();
  const file = await read();
  // A full phone still plays
  await cache?.put(key, new Response(file)).catch(() => {});
  return file;
}

export async function forgetFiles(): Promise<void> {
  if ('caches' in window) await caches.delete(CACHE);
}
