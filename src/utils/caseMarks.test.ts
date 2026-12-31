import assert from 'node:assert/strict';
import test from 'node:test';
import { caseMarks, cloudAfter, fadeAfter, marksAfter, pastOf, RUIN_HOURS } from './caseMarks';

const SEEDS = Array.from({ length: 200 }, (_, i) => Math.imul(i + 1, 0x9e3779b1) >>> 0);
const cracks = (hours: number, seed: number) => caseMarks({ seed, hours }).filter((m) => m.side === 'through').length;
const scratches = (hours: number, seed: number) => caseMarks({ seed, hours }).filter((m) => m.side !== 'through');

test('a new case has no marks, and the first ones come in the first hours', () => {
  for (const seed of SEEDS) {
    assert.deepEqual(caseMarks({ seed, hours: 0 }), []);
    assert.ok(scratches(2, seed).length > 0);
  }
});

test('marks only join the ones already there', () => {
  for (const seed of SEEDS.slice(0, 20)) {
    let before = scratches(1, seed);
    for (const hours of [10, 30, 100, 300, RUIN_HOURS]) {
      const now = scratches(hours, seed);
      assert.ok(now.length > before.length);
      assert.deepEqual(now.slice(0, before.length), before);
      assert.ok(cracks(hours, seed) >= cracks(hours / 2, seed));
      before = now;
    }
  }
});

test('each stage is worse: the paper fades after some tens of hours, and only then the acrylic breaks', () => {
  assert.equal(fadeAfter(10), 0);
  assert.ok(fadeAfter(100) > 0.2 && fadeAfter(300) > fadeAfter(100));
  assert.equal(cloudAfter(50), 0);
  assert.ok(cloudAfter(300) > cloudAfter(120));
  assert.equal(fadeAfter(RUIN_HOURS), 1);
  assert.equal(cloudAfter(RUIN_HOURS), 1);
  for (const seed of SEEDS) {
    assert.equal(cracks(50, seed), 0);
    assert.ok(cracks(RUIN_HOURS, seed) > 0);
  }
});

test('after the ruin nothing more is added', () => {
  assert.equal(marksAfter(RUIN_HOURS * 50), marksAfter(RUIN_HOURS));
});

test('no two cases had the same life', () => {
  assert.equal(new Set(SEEDS.map((seed) => JSON.stringify(pastOf(seed)))).size, SEEDS.length);
  assert.equal(new Set(SEEDS.map((seed) => JSON.stringify(caseMarks({ seed, hours: 100 })))).size, SEEDS.length);
});
