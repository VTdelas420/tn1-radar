import { test } from 'node:test';
import assert from 'node:assert/strict';
import { activateRelease, isOnMap, resolveActiveReleases } from './activeReleases';
import type { MusicProject } from '../types/music';

const rel = (id: string, extra: Partial<MusicProject> = {}): MusicProject =>
  ({ id, title: id, artistName: 'Artista', releaseDate: '2026-01-01', ...extra }) as MusicProject;

const statuses = (list: MusicProject[]) => Object.fromEntries(list.map((p) => [p.id, p.mapStatus]));

test('releases saved before the status existed: the newest per artist is active', () => {
  const out = resolveActiveReleases([
    rel('a1', { ownerUid: 'A', createdAt: 100 }),
    rel('a2', { ownerUid: 'A', createdAt: 300 }),
    rel('b1', { ownerUid: 'B', createdAt: 200 }),
  ]);
  assert.deepEqual(statuses(out), { a1: 'archived', a2: 'active', b1: 'active' });
});

test('an explicitly active release wins over newer releases without a status', () => {
  const out = resolveActiveReleases([
    rel('a1', { ownerUid: 'A', createdAt: 100, mapStatus: 'active' }),
    rel('a2', { ownerUid: 'A', createdAt: 300 }),
  ]);
  assert.deepEqual(statuses(out), { a1: 'active', a2: 'archived' });
});

test('two releases marked active (bad data): only the newest stays, ties by id', () => {
  const out = resolveActiveReleases([
    rel('a1', { ownerUid: 'A', createdAt: 100, mapStatus: 'active' }),
    rel('a3', { ownerUid: 'A', createdAt: 100, mapStatus: 'active' }),
    rel('a2', { ownerUid: 'A', createdAt: 50, mapStatus: 'active' }),
  ]);
  assert.deepEqual(statuses(out), { a1: 'archived', a3: 'active', a2: 'archived' });
});

test('the result does not depend on the order releases were loaded', () => {
  const list = [
    rel('x', { ownerUid: 'A', createdAt: 5 }),
    rel('y', { ownerUid: 'A', createdAt: 5 }),
    rel('z', { ownerUid: 'A', createdAt: 1 }),
  ];
  assert.deepEqual(statuses(resolveActiveReleases(list)), statuses(resolveActiveReleases([...list].reverse())));
});

test('archived releases stay archived even if they are the only ones', () => {
  const out = resolveActiveReleases([rel('a1', { ownerUid: 'A', mapStatus: 'archived' })]);
  assert.equal(out[0].mapStatus, 'archived');
  assert.equal(isOnMap(out[0]), false);
});

test('publishing locally archives the artist\'s previous release and keeps everyone else', () => {
  const before = resolveActiveReleases([
    rel('a1', { ownerUid: 'A', createdAt: 1 }),
    rel('b1', { ownerUid: 'B', createdAt: 1 }),
  ]);
  const after = activateRelease(before, rel('a2', { ownerUid: 'A', createdAt: 2 }));
  assert.deepEqual(statuses(after), { a2: 'active', a1: 'archived', b1: 'active' });
  // nothing is removed
  assert.equal(after.length, 3);
});

test('demo releases without an account are grouped by artist name', () => {
  const out = resolveActiveReleases([
    rel('d1', { artistName: 'Coletivo X', releaseDate: '2026-01-01' }),
    rel('d2', { artistName: 'coletivo x ', releaseDate: '2026-03-01' }),
    rel('d3', { artistName: 'Outro', releaseDate: '2025-01-01' }),
  ]);
  assert.deepEqual(statuses(out), { d1: 'archived', d2: 'active', d3: 'active' });
});
