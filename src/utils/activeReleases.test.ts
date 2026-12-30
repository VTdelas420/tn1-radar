import { test } from 'node:test';
import assert from 'node:assert/strict';
import { artistKey, isOnMap, resolveActiveReleases, slugify } from './activeReleases';
import type { MusicProject } from '../types/music';

const rel = (id: string, extra: Partial<MusicProject> = {}): MusicProject =>
  ({ id, title: id, artistName: 'Artista', releaseDate: '2026-01-01', ...extra }) as MusicProject;

const statuses = (list: MusicProject[]) => Object.fromEntries(list.map((p) => [p.id, p.mapStatus]));

test('releases saved before the status existed: the newest per artist is active', () => {
  const out = resolveActiveReleases([
    rel('a1', { artistName: 'A', createdAt: 100 }),
    rel('a2', { artistName: 'A', createdAt: 300 }),
    rel('b1', { artistName: 'B', createdAt: 200 }),
  ]);
  assert.deepEqual(statuses(out), { a1: 'archived', a2: 'active', b1: 'active' });
});

test('an explicitly active release wins over newer releases without a status', () => {
  const out = resolveActiveReleases([
    rel('a1', { artistName: 'A', createdAt: 100, mapStatus: 'active' }),
    rel('a2', { artistName: 'A', createdAt: 300 }),
  ]);
  assert.deepEqual(statuses(out), { a1: 'active', a2: 'archived' });
});

test('two releases marked active (bad data): only the newest stays, ties by id', () => {
  const out = resolveActiveReleases([
    rel('a1', { artistName: 'A', createdAt: 100, mapStatus: 'active' }),
    rel('a3', { artistName: 'A', createdAt: 100, mapStatus: 'active' }),
    rel('a2', { artistName: 'A', createdAt: 50, mapStatus: 'active' }),
  ]);
  assert.deepEqual(statuses(out), { a1: 'archived', a3: 'active', a2: 'archived' });
});

test('the result does not depend on the order releases were loaded', () => {
  const list = [
    rel('x', { artistName: 'A', createdAt: 5 }),
    rel('y', { artistName: 'A', createdAt: 5 }),
    rel('z', { artistName: 'A', createdAt: 1 }),
  ];
  assert.deepEqual(statuses(resolveActiveReleases(list)), statuses(resolveActiveReleases([...list].reverse())));
});

test('archived releases stay archived even if they are the only ones', () => {
  const out = resolveActiveReleases([rel('a1', { artistName: 'A', mapStatus: 'archived' })]);
  assert.equal(out[0].mapStatus, 'archived');
  assert.equal(isOnMap(out[0]), false);
});

test('demo releases without an account are grouped by artist name', () => {
  const out = resolveActiveReleases([
    rel('d1', { artistName: 'Coletivo X', releaseDate: '2026-01-01' }),
    rel('d2', { artistName: 'coletivo x ', releaseDate: '2026-03-01' }),
    rel('d3', { artistName: 'Outro', releaseDate: '2025-01-01' }),
  ]);
  assert.deepEqual(statuses(out), { d1: 'archived', d2: 'active', d3: 'active' });
});

test('names become addresses, and no artist is left without a key', () => {
  assert.equal(slugify('  Pirâmide Nº 2 '), 'piramide-n-2');
  assert.match(artistKey('音楽'), /^[a-z0-9-]{1,100}$/);
  assert.notEqual(artistKey('音楽'), artistKey('音'));
});
