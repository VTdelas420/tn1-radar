import assert from 'node:assert/strict';
import test from 'node:test';
import { BARS, barsAt } from './songBars';

test('barsAt stretches the measured bars to the display and glides between moments', () => {
  const song = new Uint8Array(BARS * 2);
  song.fill(255, BARS); // silence, then everything at full strength
  assert.deepEqual(barsAt(song, 0, 3), [0, 0, 0]);
  assert.deepEqual(barsAt(song, 0.05, 60).map((v) => Math.round(v * 100)), Array(60).fill(100));
  assert.equal(Math.round(barsAt(song, 0.025, 1)[0] * 100), 50);
});

test('past the end of the song every bar is down', () => {
  assert.deepEqual(barsAt(new Uint8Array(BARS).fill(255), 9, 2), [0, 0]);
});
