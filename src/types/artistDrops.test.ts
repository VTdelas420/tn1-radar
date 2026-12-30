import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { OPEN_TEST } from '../config/phase';
import { artistId, distanceText, dropsOfDisc, metersBetween, musicPromise, noteParts, unseenDrops, type ArtistDrop } from './artistDrops';

const disc = { id: 'piramide', artistName: 'Malcher' };
const base = { artistName: 'Malcher', status: 'live' as const };
const drops: ArtistDrop[] = [
  { ...base, id: 'n1', kind: 'note', projectId: 'piramide', text: 'antigo', createdAt: 1 },
  { ...base, id: 'n2', kind: 'note', projectId: 'piramide', text: 'novo', createdAt: 5 },
  { ...base, id: 'm1', kind: 'music', title: 'Projeto', songs: [], city: 'Samambaia', state: 'DF', coordinates: { lat: -15.87, lng: -48.08 }, createdAt: 4 },
  { ...base, id: 'm2', kind: 'music', title: 'Espera', songs: [], city: 'Gama', state: 'DF', coordinates: { lat: -16, lng: -48 }, createdAt: 3, status: 'waiting' },
  // Someone else writing on this disc
  { ...base, id: 'x1', kind: 'note', projectId: 'piramide', text: 'intruso', createdAt: 9, artistName: 'Arbage' },
];

test('a disc shows its newest note and the approved music still to get', () => {
  const { note, music } = dropsOfDisc(drops, disc, []);
  assert.equal(note?.id, 'n2');
  assert.deepEqual(music.map((m) => m.id), ['m1']);
  assert.deepEqual(dropsOfDisc(drops, disc, ['m1']).music, []);
  assert.equal(dropsOfDisc(drops, { id: 'outro', artistName: 'Malcher' }, []).note, undefined);
});

test('the sign of something new counts each thing once, until it is seen', () => {
  const second = { id: 'outro', artistName: 'Malcher' };
  assert.deepEqual(unseenDrops(drops, [disc, second], [], []), ['n2', 'm1']);
  assert.deepEqual(unseenDrops(drops, [disc], ['m1'], ['n2']), []);
  assert.deepEqual(unseenDrops(drops, [], [], []), []);
});

test('the promise uses the article only when we know it', () => {
  assert.equal(musicPromise('Malcher', 'o', false), 'Com este disco, você resgata a música que o Malcher deixa pela cidade.');
  assert.equal(musicPromise('Ana', undefined, true), 'A música que Ana deixa pela cidade aparece no seu mapa.');
});

test('links in a note open with a tap, and only web ones', () => {
  assert.deepEqual(noteParts('Clipe novo: https://www.youtube.com/watch?v=abc&t=3. Vejam!'), [
    { text: 'Clipe novo: ' },
    { text: 'youtube.com/watch?v=abc&t=3', url: 'https://www.youtube.com/watch?v=abc&t=3' },
    { text: '. Vejam!' },
  ]);
  assert.deepEqual(noteParts('javascript:alert(1)'), [{ text: 'javascript:alert(1)' }]);
  assert.deepEqual(noteParts('sem link'), [{ text: 'sem link' }]);
});

test('the database opens to everyone only while the app is in its test phase', () => {
  const rules = readFileSync('firestore.rules', 'utf8');
  assert.match(rules, new RegExp(`function openTest\\(\\) \\{\\s*return ${OPEN_TEST};`));
});

test('a slash in the name does not break the document address', () => {
  assert.equal(artistId('A/B/C'), 'A-B-C');
});

test('distances are measured and said in plain words', () => {
  // One hundredth of a degree of latitude is about 1112 m
  assert.ok(Math.abs(metersBetween({ lat: -15.87, lng: -48.08 }, { lat: -15.88, lng: -48.08 }) - 1112) < 2);
  assert.equal(distanceText(348), 'Faltam 350 metros');
  assert.equal(distanceText(3), 'Faltam 10 metros');
  assert.equal(distanceText(1100), 'Falta 1,1 km');
  assert.equal(distanceText(23_400), 'Faltam 23 km');
});
