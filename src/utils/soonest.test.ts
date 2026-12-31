import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bestInTime } from './soonest';

const after = <T>(ms: number, it: T) => new Promise<T>((done) => setTimeout(() => done(it), ms));
const fails = (ms: number) => new Promise<string>((_, fail) => setTimeout(() => fail(new Error('fora do ar')), ms));

test('a melhor versão chega a tempo e a leve nem é pedida', async () => {
  let asked = 0;
  const light = () => (asked++, after(0, 'leve'));
  assert.equal(await bestInTime(after(5, 'cd'), light, 60), 'cd');
  await after(80, null);
  assert.equal(asked, 0);
});
test('com a internet lenta toca a leve', async () => {
  assert.equal(await bestInTime(after(80, 'cd'), () => after(5, 'leve'), 20), 'leve');
});
test('sem a versão do CD, toca a leve na hora', async () => {
  assert.equal(await bestInTime(fails(5), () => after(5, 'leve'), 1000), 'leve');
});
test('lenta e sem a leve, espera a do CD', async () => {
  assert.equal(await bestInTime(after(60, 'cd'), () => fails(5), 20), 'cd');
});
test('sem nenhuma das duas, avisa que não deu', async () => {
  await assert.rejects(bestInTime(fails(5), () => fails(5), 20));
});
