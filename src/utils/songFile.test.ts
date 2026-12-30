import assert from 'node:assert/strict';
import { test } from 'node:test';
import { songTitle, songType } from './songFile';

test('MP3 and M4A are recognised, also when the phone gives no type', () => {
  assert.equal(songType({ name: 'a.m4a', type: 'audio/x-m4a' }), 'audio/mp4');
  assert.equal(songType({ name: 'A.MP3', type: '' }), 'audio/mpeg');
  assert.equal(songType({ name: 'a.wav', type: 'audio/wav' }), undefined);
  assert.equal(songType({ name: 'a.pdf', type: '' }), undefined);
});

test('the title comes from the name of the file, without its number', () => {
  assert.equal(songTitle('03 - Minha faixa.mp3'), 'Minha faixa');
  assert.equal(songTitle('1. Céu_azul.m4a'), 'Céu azul');
  assert.equal(songTitle('1999.m4a'), '1999');
});
