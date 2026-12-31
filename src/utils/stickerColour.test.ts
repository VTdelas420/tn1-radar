import assert from 'node:assert/strict';
import test from 'node:test';
import { stickerColour, whiteOver } from './stickerColour';

const cover = (...colours: number[][]) => colours.flatMap((c) => [...c, 255]);

test('the sticker takes the tone of the cover, not its greys', () => {
  const [r, g, b] = stickerColour(cover([200, 200, 200], [120, 40, 50], [90, 90, 90], [30, 30, 30]));
  assert.ok(r > g + 0.2 && r > b + 0.15);
});

test('two opposite tones do not mix: the loudest wins', () => {
  const [r, , b] = stickerColour(cover([20, 40, 230], [20, 40, 230], [230, 140, 20]));
  assert.ok(b > r + 0.3);
});

test('white letters are read over any of them', () => {
  for (const c of [[255, 240, 0], [0, 255, 200], [255, 255, 255], [10, 10, 10], [250, 200, 210], [0, 0, 255]]) {
    assert.ok(whiteOver(stickerColour(cover(c))) >= 5.5, c.join());
  }
});

test('a black and white cover gets a grey sticker', () => {
  const [r, g, b] = stickerColour(cover([0, 0, 0], [130, 130, 130], [255, 255, 255]));
  assert.ok(r === g && g === b);
});
