import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CODE_ALPHABET, CODE_LENGTH, formatCode, generateCode, generateUniqueCodes, parseCode, redeemLink } from './cdCodes';

test('generateCode uses only the alphabet and has the right length', () => {
  for (let i = 0; i < 200; i++) {
    const code = generateCode();
    assert.equal(code.length, CODE_LENGTH);
    for (const ch of code) assert.ok(CODE_ALPHABET.includes(ch), ch);
  }
});

test('generateCode skips biased bytes', () => {
  // 248..255 must be rejected (256 % 31 = 8), so only the zeros count
  let calls = 0;
  const code = generateCode((b) => {
    calls++;
    b.fill(calls === 1 ? 255 : 0);
    return b;
  });
  assert.equal(code, CODE_ALPHABET[0].repeat(CODE_LENGTH));
  assert.equal(calls, 2);
});

test('generateUniqueCodes never repeats and avoids taken codes', () => {
  const taken = new Set(generateUniqueCodes(50));
  const fresh = generateUniqueCodes(500, taken);
  assert.equal(new Set(fresh).size, 500);
  for (const c of fresh) assert.ok(!taken.has(c));
});

test('formatCode groups in fours', () => {
  assert.equal(formatCode('ABCDEFGHJKMN'), 'ABCD-EFGH-JKMN');
});

test('parseCode accepts typed codes in any case, with dashes or spaces', () => {
  assert.equal(parseCode('abcd-efgh-jkmn'), 'ABCDEFGHJKMN');
  assert.equal(parseCode(' ABCD EFGH JKMN '), 'ABCDEFGHJKMN');
  assert.equal(parseCode('ABCDEFGHJKMN'), 'ABCDEFGHJKMN');
});

test('parseCode reads the link from the QR code', () => {
  const link = redeemLink('ABCDEFGHJKMN', 'https://tn1.app/');
  assert.equal(link, 'https://tn1.app/resgatar?codigo=ABCD-EFGH-JKMN');
  assert.equal(parseCode(link), 'ABCDEFGHJKMN');
});

test('parseCode rejects wrong length and look-alike characters', () => {
  assert.equal(parseCode('ABCD-EFGH'), null);
  assert.equal(parseCode('ABCD-EFGH-JKM0'), null); // zero
  assert.equal(parseCode('ABCD-EFGH-JKMO'), null); // letter O
  assert.equal(parseCode('ABCD-EFGH-JKMI'), null);
  assert.equal(parseCode(''), null);
});
