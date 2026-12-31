import assert from 'node:assert/strict';
import test from 'node:test';
import { REGION_LOCATIONS } from '../config/region';
import { nearestTo, stepFrom, tourOf } from './cityTour';

test('the tour passes once through every city of the region', () => {
  const tour = tourOf(REGION_LOCATIONS);
  assert.equal(tour.length, REGION_LOCATIONS.length);
  assert.equal(new Set(tour).size, REGION_LOCATIONS.length);
});

test('no step of the tour crosses the whole map', () => {
  const tour = tourOf(REGION_LOCATIONS);
  const inDF = (c: { uf: string }) => c.uf === 'DF';
  tour.forEach((city, i) => {
    const next = tour[(i + 1) % tour.length];
    if (inDF(city) && inDF(next)) assert.ok(Math.hypot(city.lat - next.lat, city.lng - next.lng) < 0.35, `${city.n} > ${next.n}`);
  });
});

const TOUR = tourOf(REGION_LOCATIONS);
const named = (n: string) => TOUR.find((c) => c.n === n)!;
const stops = TOUR.filter((c) => ['Guará', 'Samambaia', 'Planaltina', 'Cristalina'].includes(c.n));

test('the arrows only go through the cities with artists, both ways', () => {
  for (const by of [1, -1] as const) {
    const seen: string[] = [];
    let here: (typeof TOUR)[number] | null = null;
    for (let i = 0; i < stops.length * 2; i++) seen.push((here = stepFrom(stops, here, by)!).n);
    assert.deepEqual(new Set(seen.slice(0, stops.length)), new Set(stops.map((c) => c.n)));
    assert.deepEqual(seen.slice(stops.length), seen.slice(0, stops.length));
  }
});

test('from a city with nothing on it, the arrow goes to the closest one that has', () => {
  assert.equal(stepFrom(stops, named('Ceilândia'), 1)?.n, 'Samambaia');
});

test('with no artists at all there is nowhere to go', () => {
  assert.equal(stepFrom([], named('Guará'), 1), null);
});

test('a point falls in the city closest to it', () => {
  const guara = REGION_LOCATIONS.find((c) => c.n === 'Guará')!;
  assert.equal(nearestTo(REGION_LOCATIONS, { lat: guara.lat + 0.001, lng: guara.lng }).n, 'Guará');
});
