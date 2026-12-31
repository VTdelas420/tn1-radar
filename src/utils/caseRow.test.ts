import assert from 'node:assert/strict';
import { test } from 'node:test';
import { rowPlace, stepsTo } from './caseRow';

test('the shortest way around', () => {
  assert.equal(stepsTo(3, 0, 4), -1);
  assert.equal(stepsTo(1, 0, 4), 1);
  assert.equal(stepsTo(0, 7, 4), 1);
  assert.equal(stepsTo(0, 0, 1), 0);
});

test('whoever is in front stands in the same place and as bright, whatever their number', () => {
  for (const count of [undefined, 3, 4, 8, 40]) {
    const { x, back, beyond, turn, light } = rowPlace(0, count);
    for (const v of [x, back, beyond, turn]) assert.equal(Math.abs(v), 0);
    assert.equal(light, 1);
  }
});

test('the neighbours are lit on both sides, even with only three', () => {
  for (const count of [3, 4, 8, 40]) for (const steps of [-1, 1]) assert.equal(rowPlace(steps, count).light, 1);
  assert.equal(rowPlace(1, 4).x, -rowPlace(-1, 4).x);
});

test('a case changes sides in the dark', () => {
  for (const count of [3, 4, 5, 8]) for (const steps of [-count / 2, count / 2]) assert.equal(rowPlace(steps, count).light, 0);
});
