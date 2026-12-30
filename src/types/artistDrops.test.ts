import assert from 'node:assert/strict';
import { test } from 'node:test';
import { artistKey, dropsPromise, hasDrops, visibleDrops, type ArtistDrop } from './artistDrops';

const drop = (id: string, artistName: string): ArtistDrop => ({
  id,
  artistName,
  kind: 'note',
  title: 'Recado',
  city: 'Samambaia',
  state: 'DF',
  coordinates: { lat: -15.87, lng: -48.08 },
  createdAt: 1,
});
const drops = [drop('a', 'Malcher'), drop('b', 'Malcher'), drop('c', 'Arbage')];

test('without a disc, nothing the artists left shows up', () => {
  assert.deepEqual(visibleDrops(drops, []), []);
});

test('one disc shows everything that artist left, and only that artist', () => {
  assert.deepEqual(visibleDrops(drops, [{ artistName: 'Malcher' }]).map((d) => d.id), ['a', 'b']);
});

test('more discs, more points', () => {
  assert.equal(visibleDrops(drops, [{ artistName: 'Malcher' }, { artistName: 'Arbage' }]).length, 3);
});

test('two discs by the same artist do not repeat points', () => {
  assert.equal(visibleDrops(drops, [{ artistName: 'Malcher' }, { artistName: 'malcher ' }]).length, 2);
});

test('the name matches with other capitals, accents and spaces', () => {
  assert.equal(artistKey('  José  da Sílva '), artistKey('JOSE DA SILVA'));
});

test('the promise needs something already on the map', () => {
  assert.equal(hasDrops(drops, 'Arbage'), true);
  assert.equal(hasDrops(drops, 'Outro'), false);
  assert.match(dropsPromise('Malcher'), /Malcher deixa pela cidade/);
});
