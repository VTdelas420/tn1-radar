import assert from 'node:assert/strict';
import test from 'node:test';
import { RUIN_HOURS } from './caseMarks';
import { PAPERS, paperTears } from './paperTears';

const SEEDS = Array.from({ length: 300 }, (_, i) => Math.imul(i + 1, 0x9e3779b1) >>> 0);
const area = (points: [number, number][]) =>
  Math.abs(points.reduce((sum, [x, y], i) => sum + x * points[(i + 1) % points.length][1] - y * points[(i + 1) % points.length][0], 0)) / 2;
const SIDES = ['cover', 'back'] as const;
/** How much of a paper is gone, 0 to 1 */
const gone = (seed: number, hours: number, side: (typeof SIDES)[number]) => paperTears({ seed, hours }, side).reduce((sum, t) => sum + area(t.hole), 0) / (PAPERS[side].w * PAPERS[side].h);

test('both papers are whole in the first tens of hours, and torn in every ruin', () => {
  for (const side of SIDES) for (const seed of SEEDS) {
    assert.equal(paperTears({ seed, hours: 60 }, side).length, 0);
    assert.ok(paperTears({ seed, hours: RUIN_HOURS }, side).length >= 1);
  }
});

test('the same case always has the same tears, and they open with the hours', () => {
  for (const side of SIDES) for (const seed of SEEDS) {
    assert.deepEqual(paperTears({ seed, hours: 500 }, side), paperTears({ seed, hours: 500 }, side));
    assert.ok(paperTears({ seed, hours: 900 }, side).length >= paperTears({ seed, hours: 300 }, side).length);
  }
});

test('the tears are few and small, and some of the disc shows', () => {
  for (const side of SIDES) {
    const all = SEEDS.map((seed) => gone(seed, RUIN_HOURS, side));
    assert.ok(Math.max(...all) < 0.05, `up to ${Math.max(...all)}`);
    assert.ok(all.reduce((a, b) => a + b) / all.length > 0.004);
  }
});
