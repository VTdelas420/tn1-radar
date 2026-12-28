import assert from 'node:assert/strict';
import test from 'node:test';
import type { Track } from '../types/music';
import { hasExtras, playableTracks } from './discExtras';

const track = (n: number, audio?: string): Track => ({ id: `t${n}`, title: `Faixa ${n}`, durationSec: 60, trackNumber: n, audio });

test('playableTracks keeps the artist order and skips songs without a file', () => {
  const tracks = [track(3, 'c.m4a'), track(1, 'a.m4a'), track(2)];
  assert.deepEqual(playableTracks({ player: true, tracks }).map((t) => t.trackNumber), [1, 3]);
});

test('without the artist choosing the player, no song plays even when there are files', () => {
  assert.deepEqual(playableTracks({ tracks: [track(1, 'a.m4a')] }), []);
  assert.equal(hasExtras({ tracks: [track(1, 'a.m4a')] }), false);
});

test('a disc with only the video still opens its page', () => {
  assert.equal(hasExtras({ artistVideo: 'v.mp4', tracks: [] }), true);
});
