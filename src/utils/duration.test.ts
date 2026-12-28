import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatDuration, parseDuration } from './duration';

test('parseDuration reads minutes and seconds', () => {
  assert.equal(parseDuration('3:25'), 205);
  assert.equal(parseDuration(' 0:45 '), 45);
  assert.equal(parseDuration(''), 0);
  assert.equal(parseDuration('3:75'), null);
  assert.equal(parseDuration('três'), null);
});

test('formatDuration writes minutes and seconds', () => {
  assert.equal(formatDuration(205.9), '3:25');
  assert.equal(formatDuration(45), '0:45');
  assert.equal(formatDuration(0), '0:00');
});
