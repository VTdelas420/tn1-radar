import assert from 'node:assert/strict';
import { test } from 'node:test';
import { discFacts } from './discFacts';

const track = (durationSec: number) => ({ id: 'x', title: 'x', durationSec, trackNumber: 1 });

test('discFacts shows only what is known', () => {
  assert.equal(discFacts({ releaseDate: '2025', tracks: [] }), '2025');
  assert.equal(discFacts({ releaseDate: '', tracks: [track(45), track(154)] }), '2 faixas · 3 min');
  assert.equal(discFacts({ releaseDate: '2026-05-01', tracks: [track(60)] }), '2026 · 1 faixa · 1 min');
  assert.equal(discFacts({ releaseDate: '', tracks: [] }), '');
});
