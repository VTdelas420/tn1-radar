import { test } from 'node:test';
import assert from 'node:assert/strict';
import { discSlug, findDisc, parsePath, routePath, type Route } from './routes';

test('every screen has an address that opens it again', () => {
  const routes: Route[] = [
    { tab: 'shop' },
    { tab: 'map' },
    { tab: 'cd' },
    { tab: 'profile' },
    { tab: 'account' },
    { tab: 'shop', disc: 'braxilia' },
    { tab: 'shop', artist: 'arbage' },
    { tab: 'map', event: 'ev-1' },
    { tab: 'map', drop: 'm-1' },
  ];
  for (const r of routes) assert.deepEqual(parsePath(routePath(r)), r);
});

test('the QR code opens the scanner; unknown or broken addresses open the shop', () => {
  assert.deepEqual(parsePath('/resgatar'), { tab: 'cd' });
  assert.deepEqual(parsePath('/disco/braxilia/'), { tab: 'shop', disc: 'braxilia' });
  for (const p of ['/nada', '/disco', '/disco/%E0%A4%A']) assert.deepEqual(parsePath(p), { tab: 'shop' });
});

test('two discs with the same name keep different addresses', () => {
  const all = [{ id: 'p1', slug: 'noite' }, { id: 'p2', slug: 'noite' }, { id: 'p3', slug: 'gama' }, { id: 'p4', slug: '' }];
  for (const d of all) assert.equal(findDisc(discSlug(d, all), all), d);
  assert.equal(discSlug(all[2], all), 'gama');
});

test('buying, orders and the legal pages have addresses that open again', () => {
  for (const route of [
    { tab: 'shop', buy: 'braxilia' },
    { tab: 'account', order: 'tn1-braxilia_aB3_1' },
    { tab: 'sales' },
    { tab: 'hand' },
    { tab: 'fans' },
    { tab: 'privacy' },
    { tab: 'terms' },
  ] as const)
    assert.deepEqual(parsePath(routePath(route)), route);
});
