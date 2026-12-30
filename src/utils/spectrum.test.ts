import assert from 'node:assert/strict';
import test from 'node:test';
import { createSpectrum } from './spectrum';

const RATE = 16000;
const tone = (hz: number, seconds: number, volume = 0.5) =>
  Float32Array.from({ length: seconds * RATE }, (_, i) => Math.sin((i / RATE) * 2 * Math.PI * hz) * volume);
const average = (bars: Float32Array) => bars.reduce((a, b) => a + b, 0) / bars.length;

test('a low note lifts the bars on the left and a high note the ones on the right', () => {
  const song = new Float32Array(4 * RATE);
  song.set(tone(80, 2), 0);
  song.set(tone(5000, 2), 2 * RATE);
  const { at } = createSpectrum(song, RATE, 30);
  const low = at(1);
  const high = at(3);
  assert.ok(average(low.slice(0, 5)) > 0.6, 'lows on the left');
  assert.ok(average(high.slice(0, 5)) < 0.1, 'and down when the high note plays');
  assert.ok(Math.max(...high.slice(-4)) > 0.9 && Math.max(...low.slice(-4)) < 0.1, 'highs on the right');
});

test('silence keeps every bar down, and so does any time past the end', () => {
  const quiet = createSpectrum(tone(200, 1, 0.00001), RATE, 30);
  assert.ok(quiet.at(0.5).every((v) => v === 0));
  assert.ok(createSpectrum(tone(200, 1), RATE, 30).at(99).every((v) => v === 0));
});
