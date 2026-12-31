import { test } from 'node:test';
import assert from 'node:assert/strict';
import { discSlug, findDisc, isRoute, parsePath, routePath, type Route } from './routes';

test('every screen has an address that opens it again', () => {
  const routes: Route[] = [
    { tab: 'discs' },
    { tab: 'map' },
    { tab: 'cd' },
    { tab: 'account' },
    { tab: 'discs', disc: 'braxilia' },
    { tab: 'discs', artist: 'arbage' },
    { tab: 'map', event: 'ev-1' },
    { tab: 'map', drop: 'm-1' },
  ];
  for (const r of routes) assert.deepEqual(parsePath(routePath(r)), r);
});

test('the QR code opens the scanner; unknown addresses open the map, and broken ones of a disc the discs', () => {
  assert.deepEqual(parsePath('/resgatar'), { tab: 'cd' });
  assert.deepEqual(parsePath('/disco/braxilia/'), { tab: 'discs', disc: 'braxilia' });
  for (const p of ['/', '/nada', '/mapa']) assert.deepEqual(parsePath(p), { tab: 'map' });
  for (const p of ['/discos', '/meus-discos', '/disco', '/disco/%E0%A4%A']) assert.deepEqual(parsePath(p), { tab: 'discs' });
});

test('a screen that no longer exists is not opened from the history', () => {
  assert.equal(isRoute({ tab: 'map' }), true);
  assert.equal(isRoute({ tab: 'profile' } as unknown as Route), false);
  assert.equal(isRoute(undefined), false);
});

test('two discs with the same name keep different addresses', () => {
  const all = [{ id: 'p1', slug: 'noite' }, { id: 'p2', slug: 'noite' }, { id: 'p3', slug: 'gama' }, { id: 'p4', slug: '' }];
  for (const d of all) assert.equal(findDisc(discSlug(d, all), all), d);
  assert.equal(discSlug(all[2], all), 'gama');
});

test('buying, orders and the legal pages have addresses that open again', () => {
  for (const route of [
    { tab: 'discs', buy: 'braxilia' },
    { tab: 'account', order: 'tn1-braxilia_aB3_1' },
    { tab: 'sales' },
    { tab: 'hand' },
    { tab: 'fans' },
    { tab: 'privacy' },
    { tab: 'terms' },
  ] as const)
    assert.deepEqual(parsePath(routePath(route)), route);
});
