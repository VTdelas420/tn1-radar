import test from 'node:test';
import assert from 'node:assert/strict';
import { formatBrl, splitSale } from './monetization';

test('each CD sold is divided: R$ 5 for TN1 and the rest for the artist', () => {
  assert.deepEqual(splitSale(25), { artistBrl: 20, tn1Brl: 5 });
  assert.deepEqual(splitSale(30.5), { artistBrl: 25.5, tn1Brl: 5 });
  const { artistBrl, tn1Brl } = splitSale(27.9);
  assert.equal(Math.round((artistBrl + tn1Brl) * 100), 2790);
});

test('prices are written as in Brazil', () => {
  assert.match(formatBrl(25), /R\$\s?25,00/);
});
