import { test } from 'node:test';
import assert from 'node:assert/strict';
import { drawingPace } from './drawingPace';

/** Runs frames whose length depends on how sharp the drawing is; returns every sharpness asked for, and the frame it was asked at */
const play = (gapAt: (sharp: number, frame: number) => number, frames = 1000, least?: number) => {
  const pace = drawingPace(least);
  const asked: number[] = [];
  const when: number[] = [];
  let sharp = 1;
  for (let i = 0; i < frames; i++) {
    const next = pace(gapAt(sharp, i));
    if (next === undefined) continue;
    asked.push((sharp = Number(next.toFixed(2))));
    when.push(i);
  }
  return { asked, when, sharp };
};

test('a computer that keeps up draws at full sharpness', () => {
  assert.deepEqual(play(() => 17).asked, []);
});

test('a weak card gets fewer pixels until it is smooth', () => {
  const { asked } = play((sharp) => 40 * sharp * sharp, 300);
  assert.deepEqual(asked, [0.8, 0.64]);
});

test('and it tries to be sharper less and less often', () => {
  const { asked, when } = play((sharp) => 40 * sharp * sharp, 20_000);
  const tries = when.filter((_, i) => i >= 2 && asked[i] === 0.8);
  const waits = tries.slice(1).map((t, i) => t - tries[i]);
  assert.ok(tries.length < 10);
  assert.ok(waits.every((w, i) => i === 0 || w > waits[i - 1]));
});

test('it is never drawn worse than allowed', () => {
  assert.deepEqual(play((sharp) => 90 * sharp * sharp, 900, 0.8).sharp, 0.8);
});

test('a few long frames now and then change nothing', () => {
  assert.deepEqual(play((_, i) => (i % 8 === 0 ? 130 : 17)).asked, []);
});

test('slow for a moment, the sharpness comes back by itself', () => {
  const { asked, sharp } = play((s, i) => (i < 200 ? 50 * s * s : 17), 1200);
  assert.ok(asked.length > 0);
  assert.equal(sharp, 1);
});

test('when fewer pixels do not help, the sharpness comes back', () => {
  assert.deepEqual(play(() => 33.3).asked, [0.8, 1]);
});

test('a hidden tab is not a slow card', () => {
  assert.deepEqual(play(() => 1000).asked, []);
});
