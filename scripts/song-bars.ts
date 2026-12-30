// Measures the display's bars of each song once, so the app does not download and decode it again.
// Called by scripts/songs.ps1: tsx scripts/song-bars.ts <folder of 16-bit mono WAVs> <output folder>
import fs from 'node:fs';
import path from 'node:path';
import { BARS, FRAMES_PER_SECOND } from '../src/utils/songBars';
import { createSpectrum } from '../src/utils/spectrum';

const [from, to] = process.argv.slice(2);
for (const name of fs.readdirSync(from).filter((f) => f.endsWith('.wav'))) {
  const wav = fs.readFileSync(path.join(from, name));
  let at = 12;
  let rate = 0;
  while (wav.toString('latin1', at, at + 4) !== 'data') {
    if (wav.toString('latin1', at, at + 4) === 'fmt ') rate = wav.readUInt32LE(at + 12);
    const size = wav.readUInt32LE(at + 4);
    at += 8 + size + (size % 2);
  }
  const count = Math.floor(Math.min(wav.readUInt32LE(at + 4), wav.length - at - 8) / 2);
  const samples = Float32Array.from({ length: count }, (_, i) => wav.readInt16LE(at + 8 + i * 2) / 32768);
  const spectrum = createSpectrum(samples, rate, BARS);
  const frames = Math.ceil((count / rate) * FRAMES_PER_SECOND);
  const out = new Uint8Array(frames * BARS);
  for (let f = 0; f < frames; f++) out.set(spectrum.at(f / FRAMES_PER_SECOND).map((v) => Math.round(v * 255)), f * BARS);
  fs.writeFileSync(path.join(to, name.replace('.wav', '.bin')), out);
  console.log(`barras ${name}: ${Math.round(count / rate)}s, ${Math.round(out.length / 1024)} KB`);
}
