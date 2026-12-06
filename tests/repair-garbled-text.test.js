const test = require('node:test');
const assert = require('node:assert/strict');
const { repair } = require('../tools/repair-garbled-text.cjs');

test('UTF-8 text read as Windows-1256 is restored, real Arabic and Latin text is left alone', () => {
  assert.equal(repair('è€³و ¹'), '耳根', 'a no-break space turned into a plain space');
  assert.equal(repair('و–°وµ·èھ'), '新海誠', 'a trailing no-break space was trimmed');
  assert.equal(repair('مپچمپںمپ م‚ٹم‚‡مپ†مپ¾'), 'きただりょうま');
  assert.equal(repair('أحمد خالد توفيق'), null);
  assert.equal(repair('Two Cats × Winter Man'), null);
  assert.equal(repair('Gabriel García Márquez'), null);
});
