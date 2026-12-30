import { test } from 'node:test';
import assert from 'node:assert/strict';
import { insist } from './insist';

const failing = (times: number) => {
  let asked = 0;
  return { read: async () => { if (++asked <= times) throw new Error('sem rede'); return true; }, asked: () => asked };
};

test('a read that fails is asked again, and only then given up', async () => {
  const [fine, hiccup, dead] = [failing(0), failing(2), failing(99)];
  assert.equal(await insist(fine.read, false, [1, 1]), true);
  assert.equal(fine.asked(), 1);
  assert.equal(await insist(hiccup.read, false, [1, 1]), true);
  assert.equal(await insist(dead.read, false, [1, 1]), false);
  assert.equal(dead.asked(), 3);
});
