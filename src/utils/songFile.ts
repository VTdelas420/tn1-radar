/** The names phones and computers give to MP3 and M4A */
const TYPES: Record<string, string> = {
  'audio/mpeg': 'audio/mpeg',
  'audio/mp3': 'audio/mpeg',
  'audio/mp4': 'audio/mp4',
  'audio/x-m4a': 'audio/mp4',
  'audio/m4a': 'audio/mp4',
};

/** MP3 or M4A, from the type or, when the phone gives none, from the name. */
export function songType({ name, type }: Pick<File, 'name' | 'type'>): string | undefined {
  if (type) return TYPES[type];
  return /\.mp3$/i.test(name) ? 'audio/mpeg' : /\.m4a$/i.test(name) ? 'audio/mp4' : undefined;
}

/** "03 - Minha faixa.mp3" is "Minha faixa" */
export const songTitle = (name: string): string =>
  name.replace(/\.\w+$/, '').replace(/^\d{1,2}\s*[-._)]\s*/, '').replaceAll('_', ' ').trim();

/** How long it is, in seconds. Refuses a file this phone cannot play. */
export function songLength(file: File): Promise<number> {
  const url = URL.createObjectURL(file);
  const audio = new Audio();
  return new Promise<number>((resolve, reject) => {
    audio.onloadedmetadata = () => resolve(Number.isFinite(audio.duration) ? Math.round(audio.duration) : 0);
    audio.onerror = () => reject(new Error('song'));
    audio.preload = 'metadata';
    audio.src = url;
  }).finally(() => URL.revokeObjectURL(url));
}
