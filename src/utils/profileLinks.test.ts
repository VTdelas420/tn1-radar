import { test } from 'node:test';
import assert from 'node:assert/strict';
import { artistInfo, setArtistProfiles, shownName } from '../data/artists';
import { profileLinks } from './profileLinks';

test('profileLinks completes what the artist typed', () => {
  assert.deepEqual(profileLinks(['@tn1tn1tn1', ' open.spotify.com/artist/x ', 'http://youtube.com/@a', '', '@tn1tn1tn1']), {
    links: ['https://www.instagram.com/tn1tn1tn1', 'https://open.spotify.com/artist/x', 'https://youtube.com/@a'],
    wrong: [],
  });
});

test('profileLinks refuses what is not an address', () => {
  assert.deepEqual(profileLinks(['meu insta', 'arbage', 'javascript:alert(1)']).links, []);
  assert.equal(profileLinks(['meu insta', 'arbage', 'javascript:alert(1)']).wrong.length, 3);
});

test('what the artist saved takes the place of what came with the app', () => {
  assert.equal(shownName('Malcher'), 'Malcher');
  setArtistProfiles([{ artistName: 'Malcher', shownName: 'Malcher DF', bio: 'Oi', updatedAt: 1 }]);
  assert.equal(shownName('Malcher'), 'Malcher DF');
  assert.equal(artistInfo('Malcher')?.from, undefined);
  assert.equal(artistInfo('Malcher')?.article, 'o');
  assert.equal(shownName('Savita'), 'savita');
  setArtistProfiles([]);
  assert.equal(artistInfo('Malcher')?.from, 'Samambaia, DF');
});
