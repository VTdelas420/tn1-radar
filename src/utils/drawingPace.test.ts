import { test } from 'node:test';
import assert from 'node:assert/strict';
import { drawingPace } from './drawingPace';

/** Runs frames whose length depends on how sharp the drawing is; returns every sharpness asked for */
const play = (gapAt: (sharp: number) => number, frames = 1000) => {
  const pace = drawingPace();
  const asked: number[] = [];
  let sharp = 1;
  for (let i = 0; i < frames; i++) {
    const next = pace(gapAt(sharp));
    if (next !== undefined) asked.push((sharp = next));
  }
  return asked;
};

test('a computer that keeps up draws at full sharpness', () => {
  assert.deepEqual(play(() => 17), []);
});

test('a weak card gets fewer pixels until it is smooth, and stops there', () => {
  const asked = play((sharp) => 40 * sharp * sharp);
  assert.ok(asked.length > 0 && asked.length < 4);
  assert.ok(40 * asked.at(-1)! ** 2 < 24);
});

test('when fewer pixels do not help, the sharpness comes back', () => {
  assert.deepEqual(play(() => 33.3), [0.8, 1]);
});

test('a hidden tab is not a slow card', () => {
  assert.deepEqual(play(() => 1000), []);
});
