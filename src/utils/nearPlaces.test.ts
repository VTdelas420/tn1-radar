import assert from 'node:assert/strict';
import { test } from 'node:test';
import { nearPlaces } from './nearPlaces';

test('neighbouring cities go together, and a row of them does not become one', () => {
  const at = (lng: number) => ({ lat: 0, lng });
  assert.deepEqual(nearPlaces([at(0), at(0.05), at(0.3)], 0.1).map((g) => g.length), [2, 1]);
  assert.ok(nearPlaces([at(0), at(0.09), at(0.18), at(0.27)], 0.1).length > 1);
});
