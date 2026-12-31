import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isInShop, releaseDisc, type Release } from '../types/releases';
import { isOnMap } from './activeReleases';

const release: Release = {
  id: 'r1', title: 'Disco Novo', artistName: 'Artista', cover: 'data:image/jpeg;base64,', releaseDate: '2027-03-01', cdReady: false, published: false, createdAt: 1,
};

test('a release only enters the shop when the team puts it there', () => {
  assert.equal(isInShop('r1', { out: [], releases: [release] }), false);
  assert.equal(isInShop('r1', { out: [], releases: [{ ...release, published: true }] }), true);
});

test('any disc can be taken out, also the ones that come with the app', () => {
  assert.equal(isInShop('tn1-braxilia', { out: [], releases: [] }), true);
  assert.equal(isInShop('tn1-braxilia', { out: ['tn1-braxilia'], releases: [] }), false);
  assert.equal(isInShop('r1', { out: ['r1'], releases: [{ ...release, published: true }] }), false);
});

test('without a place the disc is not on the map', () => {
  assert.equal(isOnMap(releaseDisc(release)), false);
  const placed = releaseDisc({ ...release, place: 'Guará|DF' });
  assert.equal(isOnMap(placed), true);
  assert.equal(placed.slug, 'disco-novo');
});
