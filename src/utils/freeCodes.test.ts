import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { CdCopyCode } from '../lib/cdStore';
import { freeCodes, type Order } from './orders';

const codes = (n: number, more: Partial<CdCopyCode> = {}) => Array.from({ length: n }, () => ({ ...more }) as CdCopyCode);
const sent = (n: number) => Array.from({ length: n }, () => ({ projectId: 'd', status: 'delivered', delivery: 'uber' }) as Order);

test('the free codes beyond the CDs TN1 has are still without a CD', () => {
  const r = freeCodes('d', 7, [], [...codes(15), ...codes(5, { withArtist: true })]);
  assert.deepEqual(r, { free: 15, here: 7, delivered: 0, noCd: 8, noCode: 0 });
});

test('a CD delivered with its code not used yet is not one to be made', () => {
  assert.equal(freeCodes('d', 2, sent(4), codes(10)).noCd, 4);
  assert.equal(freeCodes('d', 2, sent(4), [...codes(6), ...codes(4, { redeemedAt: 1 })]).noCd, 4);
});

test('more CDs than codes: some have no code', () => {
  assert.equal(freeCodes('d', 8, [], codes(5)).noCode, 3);
});
