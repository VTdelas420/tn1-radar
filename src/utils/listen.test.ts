import { test } from 'node:test';
import assert from 'node:assert/strict';
import { listenLink, projectLinks } from './listen';

test('listenLink names Spotify and accepts other services', () => {
  assert.equal(listenLink({ listenUrl: ' https://open.spotify.com/album/abc ' })?.label, 'Ouvir no Spotify');
  assert.equal(listenLink({ listenUrl: 'https://artista.bandcamp.com/album/x' })?.label, 'Ouvir');
  assert.equal(listenLink({ listenUrl: 'https://open.spotify.com.golpe.com/x' })?.label, 'Ouvir');
});

test('listenLink refuses missing or unsafe addresses', () => {
  assert.equal(listenLink({}), null);
  assert.equal(listenLink({ listenUrl: 'spotify' }), null);
  assert.equal(listenLink({ listenUrl: 'javascript:alert(1)' }), null);
  assert.equal(listenLink({ listenUrl: 'http://open.spotify.com/x' }), null);
});

test('projectLinks lists Spotify first, names each service and drops repeats and unsafe ones', () => {
  const links = projectLinks({
    listenUrl: 'https://open.spotify.com/album/abc',
    links: [
      'https://www.youtube.com/watch?v=x',
      'https://open.spotify.com/album/abc',
      'javascript:alert(1)',
      '',
      'https://artista.bandcamp.com/album/x',
      'https://youtube.com.golpe.com/x',
    ],
  });
  assert.deepEqual(links.map((l) => l.name), ['Spotify', 'YouTube', 'Bandcamp', 'youtube.com.golpe.com']);
  assert.deepEqual(projectLinks({}), []);
});
