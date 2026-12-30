/** The display's bars of a song, measured beforehand by `npm run songs`: one byte per bar, moment after moment. */
export const BARS = 40;
export const FRAMES_PER_SECOND = 20;

/** `count` bars (0 to 1) at this second of the song. */
export function barsAt(song: Uint8Array, seconds: number, count: number): number[] {
  const at = Math.max(0, seconds * FRAMES_PER_SECOND);
  const frame = Math.floor(at);
  const bar = (f: number, x: number) => {
    const i = Math.floor(x);
    const here = song[f * BARS + i] ?? 0;
    const next = i + 1 < BARS ? (song[f * BARS + i + 1] ?? 0) : here;
    return here + (next - here) * (x - i);
  };
  return Array.from({ length: count }, (_, i) => {
    const x = count > 1 ? (i * (BARS - 1)) / (count - 1) : 0;
    const now = bar(frame, x);
    return (now + (bar(frame + 1, x) - now) * (at - frame)) / 255;
  });
}

const songs = new Map<string, Promise<Uint8Array | null>>();

/** Reads a song's bars once; null when they cannot be read. */
export function loadBars(url: string): Promise<Uint8Array | null> {
  let song = songs.get(url);
  if (!song) {
    song = fetch(url)
      .then(async (r) => (r.ok ? new Uint8Array(await r.arrayBuffer()) : Promise.reject()))
      .catch(() => {
        songs.delete(url);
        return null;
      });
    songs.set(url, song);
  }
  return song;
}
