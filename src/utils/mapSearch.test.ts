import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalize, searchMap, type SearchPlace, searchDiscs } from './mapSearch';
import type { MusicProject } from '../types/music';
import type { CityEvent } from '../types/events';

const rel = (id: string, extra: Partial<MusicProject>): MusicProject =>
  ({ id, title: id, artistName: 'X', artistHandle: '@x', genre: 'Rap', subgenre: '', city: 'Gama', tags: [], releaseDate: '2026-01-01', ...extra }) as MusicProject;

const places: SearchPlace[] = [
  { name: 'Ceilândia', sub: 'RA do DF', lat: -15.82, lng: -48.11, zoom: 13 },
  { name: 'Ceilândia Norte', sub: 'Bairro de Ceilândia', lat: -15.81, lng: -48.1, zoom: 15 },
  { name: 'Taguatinga', sub: 'RA do DF', lat: -15.83, lng: -48.05, zoom: 13 },
];

test('accents and capitals do not matter', () => {
  assert.equal(normalize('  CEILÂNDIA  Norte '), 'ceilandia norte');
  const r = searchMap('ceilandia', { projects: [], events: [], places });
  assert.deepEqual(r.map((x) => x.label), ['Ceilândia', 'Ceilândia Norte']);
});

test('needs at least two letters', () => {
  assert.equal(searchMap('c', { projects: [], events: [], places }).length, 0);
});

test('artists appear once, with their release on the map; archived releases are not searched', () => {
  const projects = [
    rel('old', { artistName: 'MC Cerrado', createdAt: 1, mapStatus: 'archived', title: 'Antigo' }),
    rel('new', { artistName: 'MC Cerrado', createdAt: 2, mapStatus: 'active', title: 'Novo' }),
  ];
  const r = searchMap('cerrado', { projects, events: [], places: [] });
  const artist = r.find((x) => x.kind === 'artist');
  assert.equal(artist?.kind === 'artist' && artist.release.id, 'new');
  assert.equal(r.filter((x) => x.kind === 'artist').length, 1);
  assert.equal(searchMap('antigo', { projects, events: [], places: [] }).length, 0);
});

test('events are found by name or venue', () => {
  const ev = { id: 'e', title: 'Batalha da Praça', venueName: 'Praça do Cidadão', city: 'Ceilândia' } as CityEvent;
  for (const q of ['batalha', 'cidadao']) {
    assert.equal(searchMap(q, { projects: [], events: [ev], places: [] })[0]?.kind, 'event', q);
  }
});

test('better matches come first, never by popularity', () => {
  const projects = [
    rel('a', { title: 'Noite no Gama', mapStatus: 'active' }),
    rel('b', { title: 'Gama Noturno', mapStatus: 'active' }),
  ];
  const r = searchMap('gama', { projects, events: [], places: [] }).filter((x) => x.kind === 'release');
  assert.deepEqual(r.map((x) => x.label), ['Gama Noturno', 'Noite no Gama']);
});

test('an artist comes before the places with a name alike', () => {
  const projects = [rel('x', { artistName: 'Malcher' })];
  const fumal: SearchPlace = { name: 'Setor Fumal', sub: 'Bairro de Luziânia', lat: -16.2, lng: -47.9, zoom: 14 };
  assert.deepEqual(searchMap('mal', { projects, events: [], places: [fumal] }).map((r) => r.label), ['Malcher', 'Setor Fumal']);
});

test('the list is searched by artist or disc, without accents, and nobody comes first', () => {
  const discs = [
    { title: 'Pirâmide', artistName: 'Malcher' },
    { title: 'Braxília', artistName: 'Arbage' },
    { title: 'Outro', artistName: 'Arbage' },
  ];
  const titles = (q: string) => searchDiscs(q, discs).map((d) => d.title);
  assert.deepEqual(titles(''), ['Braxília', 'Outro', 'Pirâmide']);
  assert.deepEqual(titles('arb'), ['Braxília', 'Outro']);
  assert.deepEqual(titles(' PIRAMIDE '), ['Pirâmide']);
  assert.deepEqual(titles('m'), ['Pirâmide']);
  assert.deepEqual(titles('xyz'), []);
});
