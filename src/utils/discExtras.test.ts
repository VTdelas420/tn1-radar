import assert from 'node:assert/strict';
import test from 'node:test';
import type { Track } from '../types/music';
import { playableTracks, songsBeforeBuying } from './discExtras';
import { dayOf, dayStart, spotifyDay } from './openSongs';

const track = (n: number, audio?: string): Track => ({ id: `t${n}`, title: `Faixa ${n}`, durationSec: 60, trackNumber: n, audio });

test('playableTracks keeps the artist order and skips songs without a file', () => {
  const tracks = [track(3, 'c.m4a'), track(1, 'a.m4a'), track(2)];
  assert.deepEqual(playableTracks({ player: true, tracks }).map((t) => t.trackNumber), [1, 3]);
});

test('without the artist choosing the player, no song plays even when there are files', () => {
  assert.deepEqual(playableTracks({ tracks: [track(1, 'a.m4a')] }), []);
});

const three = [track(1, 'a.m4a'), track(2, 'b.m4a'), track(3, 'c.m4a')];
const numbers = (songs: Track[]) => songs.map((t) => t.trackNumber);
const NOW = Date.UTC(2026, 11, 31, 12);

test('before buying, only the songs the artist opened play', () => {
  const { open, locked } = songsBeforeBuying({ player: true, tracks: three, releaseDate: '2027-02-02', opening: { open: [1, 3] } }, NOW);
  assert.deepEqual([numbers(open), numbers(locked)], [[1, 3], [2]]);
});

test('a disc already on Spotify is open whole, but one with a later date is not', () => {
  const disc = { player: true, tracks: three, listenUrl: 'https://open.spotify.com/album/x' };
  assert.equal(songsBeforeBuying({ ...disc, releaseDate: '2025' }, NOW).open.length, 3);
  assert.equal(songsBeforeBuying({ ...disc, releaseDate: '2027-02-02' }, NOW).locked.length, 3);
});

test('on the day it comes to Spotify the songs open by themselves, but never the bonus', () => {
  const disc = { player: true, tracks: three, releaseDate: '2027', opening: { open: [3, 1], bonus: 3, opensAt: dayStart('2027-02-02') } };
  assert.deepEqual(numbers(songsBeforeBuying(disc, NOW).open), [1]);
  assert.deepEqual(numbers(songsBeforeBuying(disc, dayStart('2027-02-02') - 1).open), [1]);
  const { open, locked } = songsBeforeBuying(disc, dayStart('2027-02-02'));
  assert.deepEqual([numbers(open), numbers(locked)], [[1, 2], [3]]);
});

test('the day of Spotify is the one in Brasília, and is only said while it is ahead', () => {
  const opensAt = dayStart('2027-02-02');
  assert.equal(dayOf(opensAt), '2027-02-02');
  assert.equal(spotifyDay({ open: [], opensAt }, NOW), '2 de fevereiro');
  assert.equal(spotifyDay({ open: [], opensAt: dayStart('2028-02-02') }, NOW), '2 de fevereiro de 2028');
  assert.equal(spotifyDay({ open: [], opensAt }, opensAt), null);
});

test('without the player nothing is said to be locked', () => {
  assert.deepEqual(songsBeforeBuying({ tracks: three, releaseDate: '2025' }, NOW), { open: [], locked: [] });
});
