import { test } from 'node:test';
import assert from 'node:assert/strict';
import { NO_FILTERS, activeFilterCount, eventPasses, releasePasses } from './mapFilters';
import type { CityEvent } from '../types/events';
import type { MusicProject } from '../types/music';

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
// Wednesday 12 Nov 2025, 18:00 in Brasília
const NOW = Date.UTC(2025, 10, 12, 21, 0, 0);

const ev = (startIn: number, extra: Partial<CityEvent> = {}): CityEvent =>
  ({ id: 'e', startsAt: NOW + startIn, endsAt: NOW + startIn + 3 * HOUR, entry: 'free', ...extra }) as CityEvent;
const rel = (ageMs: number): MusicProject => ({ id: 'r', createdAt: NOW - ageMs, releaseDate: '' }) as MusicProject;

test('AGORA: events happening or starting in the next 6 hours', () => {
  const f = { ...NO_FILTERS, now: true };
  assert.equal(eventPasses(ev(-HOUR), f, NOW), true, 'happening');
  assert.equal(eventPasses(ev(5 * HOUR), f, NOW), true, 'in 5h');
  assert.equal(eventPasses(ev(8 * HOUR), f, NOW), false, 'in 8h');
});

test('AGORA: releases from the last 7 days', () => {
  const f = { ...NO_FILTERS, now: true };
  assert.equal(releasePasses(rel(2 * DAY), f, NOW), true);
  assert.equal(releasePasses(rel(10 * DAY), f, NOW), false);
});

test('today, this week and entry filters', () => {
  assert.equal(eventPasses(ev(4 * HOUR), { ...NO_FILTERS, eventTime: 'today' }, NOW), true, 'tonight 22h');
  assert.equal(eventPasses(ev(8 * HOUR), { ...NO_FILTERS, eventTime: 'today' }, NOW), false, 'after midnight');
  assert.equal(eventPasses(ev(3 * DAY), { ...NO_FILTERS, eventTime: 'week' }, NOW), true);
  assert.equal(eventPasses(ev(9 * DAY), { ...NO_FILTERS, eventTime: 'week' }, NOW), false);
  assert.equal(eventPasses(ev(DAY, { entry: 'paid' }), { ...NO_FILTERS, eventEntry: 'free' }, NOW), false);
  assert.equal(eventPasses(ev(DAY, { entry: 'paid' }), { ...NO_FILTERS, eventEntry: 'paid' }, NOW), true);
});

test('a weekly event counts by its next edition', () => {
  const weekly = ev(-6 * DAY, { recurrence: 'weekly' }); // last edition 6 days ago, next one tomorrow
  assert.equal(eventPasses(weekly, { ...NO_FILTERS, eventTime: 'week' }, NOW), true);
  assert.equal(eventPasses(weekly, { ...NO_FILTERS, now: true }, NOW), false);
});

test('ended events never pass, recent filter counts, drawer badge', () => {
  assert.equal(eventPasses(ev(-5 * HOUR), NO_FILTERS, NOW), false);
  assert.equal(releasePasses(rel(40 * DAY), { ...NO_FILTERS, recentReleases: true }, NOW), false);
  assert.equal(activeFilterCount({ now: true, eventTime: 'today', eventEntry: 'free', recentReleases: false }), 2);
});
