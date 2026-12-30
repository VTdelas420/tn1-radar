/**
 * The bars of a radio's display: how strong each pitch of a song is at a given moment, from the
 * lows to the highs (0 to 1). It is read from the file, not from the player's own sound: passing
 * the player through Web Audio would make the music stop when an iPhone locks its screen.
 */

/** Samples looked at each time; a power of two, for the fast Fourier transform */
const WINDOW = 1024;
/** The first and last bars, in Hz */
const LOWEST = 50;
const HIGHEST = 7000;
/** How far below its own loud moments a pitch disappears, in dB */
const RANGE = 24;
/** Quieter than this is silence, and is not amplified */
const FLOOR = 0.0005;

const hann = Float32Array.from({ length: WINDOW }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / WINDOW));
const real = new Float32Array(WINDOW);
const imag = new Float32Array(WINDOW);

/** Leaves in `real` the strength of each frequency around `centre` */
function transform(samples: Float32Array, centre: number) {
  const bits = Math.log2(WINDOW);
  for (let i = 0; i < WINDOW; i++) {
    let flipped = 0;
    for (let b = 0; b < bits; b++) flipped |= ((i >> b) & 1) << (bits - 1 - b);
    real[flipped] = (samples[centre - WINDOW / 2 + i] ?? 0) * hann[i];
  }
  imag.fill(0);
  for (let size = 2; size <= WINDOW; size *= 2) {
    const half = size / 2;
    for (let k = 0; k < half; k++) {
      const angle = (-2 * Math.PI * k) / size;
      const c = Math.cos(angle);
      const s = Math.sin(angle);
      for (let i = k; i < WINDOW; i += size) {
        const j = i + half;
        const re = real[j] * c - imag[j] * s;
        const im = real[j] * s + imag[j] * c;
        real[j] = real[i] - re;
        imag[j] = imag[i] - im;
        real[i] += re;
        imag[i] += im;
      }
    }
  }
  for (let i = 0; i < WINDOW / 2; i++) real[i] = (Math.hypot(real[i], imag[i]) * 4) / WINDOW;
}

export interface Spectrum {
  /** The bars at this second of the song */
  at: (seconds: number) => Float32Array;
}

export function createSpectrum(samples: Float32Array, sampleRate: number, bars: number): Spectrum {
  const top = Math.min(HIGHEST, sampleRate / 2.2);
  // Pitch, not frequency, spreads the bars evenly, as on a keyboard
  const edges = Array.from({ length: bars + 1 }, (_, i) => (LOWEST * (top / LOWEST) ** (i / bars) * WINDOW) / sampleRate);
  const measure = (centre: number) => {
    transform(samples, centre);
    return Float32Array.from({ length: bars }, (_, b) => {
      let peak = 0;
      for (let i = Math.floor(edges[b]); i <= edges[b + 1]; i++) peak = Math.max(peak, real[i]);
      return peak;
    });
  };
  // Each pitch against its own loud moments, so quiet recordings and the highs move too
  const probes = Array.from({ length: 120 }, (_, i) => measure(Math.round(((i + 0.5) / 120) * samples.length)));
  const loud = Array.from({ length: bars }, (_, b) => Math.max(FLOOR, probes.map((p) => p[b]).sort((x, y) => x - y)[117]));
  return {
    at: (seconds) => measure(Math.round(seconds * sampleRate)).map((v, b) => Math.min(1, Math.max(0, 1 + (20 * Math.log10(v / loud[b] || 1e-9)) / RANGE))),
  };
}

type Song = { samples: Float32Array; rate: number };
const songs = new Map<string, Promise<Song | null>>();

/** Reads a song's file, keeping only the latest two (this one and the next); null when it cannot be read. */
export function loadSong(url: string): Promise<Song | null> {
  const known = songs.get(url);
  if (known) return known;
  const song = (async () => {
    const file = await (await fetch(url)).arrayBuffer();
    // 16 kHz covers every bar and keeps a whole song small in the phone's memory
    const sound = await new OfflineAudioContext(1, 1, 16000).decodeAudioData(file);
    const samples = sound.getChannelData(0).slice();
    if (sound.numberOfChannels > 1) sound.getChannelData(1).forEach((v, i) => (samples[i] = (samples[i] + v) / 2));
    return { samples, rate: sound.sampleRate };
  })().catch(() => {
    songs.delete(url);
    return null;
  });
  songs.set(url, song);
  if (songs.size > 2) songs.delete(songs.keys().next().value!);
  return song;
}
