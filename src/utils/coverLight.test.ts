import assert from 'node:assert/strict';
import test from 'node:test';
import { lightsOf } from './coverLight';

/** A square picture whose columns have these colours */
const picture = (...columns: number[][]) => columns.flatMap(() => columns.flatMap((c) => [...c, 255]));

test('each side of the cover gives its own light, bright even on a dark cover', () => {
  const [r1, g1, b1, r2, g2, b2] = lightsOf(picture([60, 10, 10], [10, 10, 60]), 2, 2);
  assert.ok(r1 > 0.95 && g1 < 0.4 && b1 < 0.4);
  assert.ok(b2 > 0.95 && r2 < 0.4 && g2 < 0.4);
});

test('a little colour speaks louder than the greys around it', () => {
  const [r, g] = lightsOf(picture([200, 200, 200], [120, 20, 30], [90, 90, 90], [30, 30, 30]), 4, 1);
  assert.ok(r - g > 0.5);
});

test('a black cover gives a plain light', () => {
  const [r, g, b] = lightsOf(picture([0, 0, 0]), 1, 1);
  assert.ok(r === g && g === b && r > 0.5);
});

test('a strong colour does not turn into neon', () => {
  assert.ok(Math.min(...lightsOf(picture([0, 0, 255]), 1, 1)) > 0.3);
});
