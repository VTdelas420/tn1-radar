import assert from 'node:assert/strict';
import { test } from 'node:test';
import { discFacts, releaseText } from './discFacts';

const track = (durationSec: number) => ({ id: 'x', title: 'x', durationSec, trackNumber: 1 });

test('discFacts shows only what is known', () => {
  assert.equal(discFacts({ releaseDate: '2025', tracks: [] }), '2025');
  assert.equal(discFacts({ releaseDate: '', tracks: [track(45), track(154)] }), '2 faixas · 3 min');
  assert.equal(discFacts({ releaseDate: '2026-05-01', tracks: [track(60)] }), '2026 · 1 faixa · 1 min');
  assert.equal(discFacts({ releaseDate: '', tracks: [] }), '');
});

test('a disc still to come says its day, then only the year', () => {
  const disc = { releaseDate: '2027-02-02', tracks: [] };
  assert.equal(discFacts(disc, new Date(2027, 1, 1, 23).getTime()), 'sai em 2 de fevereiro de 2027');
  assert.equal(discFacts(disc, new Date(2027, 1, 2).getTime()), '2027');
  assert.equal(releaseText('2027-02-02'), '2 de fevereiro de 2027');
  assert.equal(releaseText('2025'), '2025');
});
