/** 205 → "3:25" */
export const formatDuration = (seconds: number): string =>
  `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

/** "3:25" → 205. Empty → 0 (unknown). Anything else → null. */
export function parseDuration(text: string): number | null {
  const t = text.trim();
  if (!t) return 0;
  const m = /^(\d{1,3}):([0-5]\d)$/.exec(t);
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
}
