import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatDuration } from './duration';

test('formatDuration writes minutes and seconds', () => {
  assert.equal(formatDuration(205.9), '3:25');
  assert.equal(formatDuration(45), '0:45');
  assert.equal(formatDuration(0), '0:00');
});
