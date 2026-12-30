import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { OPEN_TEST } from '../config/phase';
import { artistId, distanceText, dropsOfDisc, metersBetween, musicPromise, unseenDrops, youtubeId, type ArtistDrop } from './artistDrops';

const disc = { id: 'piramide', artistName: 'Malcher' };
const base = { artistName: 'Malcher', status: 'live' as const };
const drops: ArtistDrop[] = [
  { ...base, id: 'n1', kind: 'note', projectId: 'piramide', text: 'antigo', createdAt: 1 },
  { ...base, id: 'n2', kind: 'note', projectId: 'piramide', text: 'novo', createdAt: 5 },
  { ...base, id: 'c1', kind: 'clip', projectId: 'piramide', title: 'Clipe', youtubeId: 'aaaaaaaaaaa', createdAt: 2 },
  { ...base, id: 'c2', kind: 'clip', projectId: 'piramide', title: 'Espera', youtubeId: 'aaaaaaaaaaa', createdAt: 3, status: 'waiting' },
  { ...base, id: 'm1', kind: 'music', title: 'Projeto', songs: [], city: 'Samambaia', state: 'DF', coordinates: { lat: -15.87, lng: -48.08 }, createdAt: 4 },
  // Someone else writing on this disc
  { ...base, id: 'x1', kind: 'note', projectId: 'piramide', text: 'intruso', createdAt: 9, artistName: 'Arbage' },
];

test('a disc shows its newest note, its approved clips and the music still to get', () => {
  const { note, clips, music } = dropsOfDisc(drops, disc, []);
  assert.equal(note?.id, 'n2');
  assert.deepEqual(clips.map((c) => c.id), ['c1']);
  assert.deepEqual(music.map((m) => m.id), ['m1']);
  assert.deepEqual(dropsOfDisc(drops, disc, ['m1']).music, []);
  assert.equal(dropsOfDisc(drops, { id: 'outro', artistName: 'Malcher' }, []).note, undefined);
});

test('the sign of something new counts each thing once, until it is seen', () => {
  const second = { id: 'outro', artistName: 'Malcher' };
  assert.deepEqual(unseenDrops(drops, [disc, second], [], []), ['n2', 'c1', 'm1']);
  assert.deepEqual(unseenDrops(drops, [disc], ['m1'], ['n2', 'c1']), []);
  assert.deepEqual(unseenDrops(drops, [], [], []), []);
});

test('the promise uses the article only when we know it', () => {
  assert.equal(musicPromise('Malcher', 'o', false), 'Com este disco, você resgata a música que o Malcher deixa pela cidade.');
  assert.equal(musicPromise('Ana', undefined, true), 'A música que Ana deixa pela cidade aparece no seu mapa.');
});

test('only YouTube videos are clips', () => {
  for (const url of ['https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=3', 'https://youtu.be/dQw4w9WgXcQ?si=x', 'https://m.youtube.com/shorts/dQw4w9WgXcQ'])
    assert.equal(youtubeId(url), 'dQw4w9WgXcQ');
  for (const url of ['', 'javascript:alert(1)', 'https://instagram.com/p/dQw4w9WgXcQ', 'https://www.youtube.com/@tn1', 'https://notyoutube.com/watch?v=dQw4w9WgXcQ'])
    assert.equal(youtubeId(url), null);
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
