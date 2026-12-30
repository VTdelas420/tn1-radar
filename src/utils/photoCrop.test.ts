import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dragPhoto, wholePhoto, zoomOf, zoomPhoto } from './photoCrop';

const wide = { width: 2000, height: 1000 };

test('a photo starts whole, in the middle', () => {
  assert.deepEqual(wholePhoto(wide), { x: 1000, y: 500, side: 1000 });
  assert.equal(zoomOf(wide, wholePhoto(wide)), 1);
});

test('the photo follows the finger and stops at its edge', () => {
  assert.deepEqual(dragPhoto(wide, wholePhoto(wide), 0.25, 0.25), { x: 750, y: 500, side: 1000 });
  assert.deepEqual(dragPhoto(wide, wholePhoto(wide), -9, 0), { x: 1500, y: 500, side: 1000 });
});

test('zooming keeps what is under the fingers in place, within the limits', () => {
  const crop = zoomPhoto(wide, wholePhoto(wide), 2, 0.5, 0);
  // The right edge of the frame showed x = 1500 before, and still does
  assert.equal(crop.x + crop.side / 2, 1500);
  assert.equal(zoomPhoto(wide, crop, 99).side, 250);
  assert.equal(zoomPhoto(wide, crop, 0.1).side, 1000);
});
