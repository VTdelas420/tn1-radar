import assert from 'node:assert/strict';
import { test } from 'node:test';
import { discPlaces, groupByArtist, shopOrder } from './shopOrder';

const discs = [
  ...Array.from({ length: 9 }, (_, i) => ({ id: `many-${i}`, artistName: 'Muitos' })),
  { id: 'a', artistName: 'Áurea' },
  { id: 'b', artistName: 'Bento' },
  { id: 'c', artistName: 'Caio' },
];
const draw = () => {
  const kept = new Map<string, number>();
  return (key: string) => kept.get(key) ?? (kept.set(key, Math.random()), kept.get(key)!);
};

test('every disc is there once, and each artist stays together', () => {
  const out = shopOrder(discs, draw());
  assert.deepEqual(out.map((d) => d.id).sort(), discs.map((d) => d.id).sort());
  assert.equal(groupByArtist(out).length, 4);
  assert.deepEqual(groupByArtist(out).flat(), out);
});

test('the same draw gives the same order', () => {
  const luck = draw();
  assert.deepEqual(shopOrder(discs, luck), shopOrder([...discs].reverse(), luck));
});

test('having more discs gives no more chances to come first', () => {
  const first: Record<string, number> = {};
  for (let i = 0; i < 8000; i++) {
    const { artistName } = shopOrder(discs, draw())[0];
    first[artistName] = (first[artistName] ?? 0) + 1;
  }
  for (const n of Object.values(first)) assert.ok(n > 1800 && n < 2200, JSON.stringify(first));
});

test("the person's discs have a place each; the others share the place of their artist", () => {
  const others = [{ artistName: 'Ana' }, { artistName: 'ana' }, { artistName: 'Bia' }];
  assert.deepEqual(discPlaces(2, others), [[0], [1], [2, 3], [4]]);
  assert.deepEqual(discPlaces(0, []), []);
});
