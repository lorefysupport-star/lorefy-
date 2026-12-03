'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const gcd = require('../tools/enrich-gcd-series.cjs');

test('a creator matches whole names in the credits, never part of another name', () => {
  const c = { people: gcd.people('Derib, Ian') };
  assert.deepEqual(c.people, ['derib'], 'a name under four letters is too common to verify anything');
  assert.equal(gcd.credited(c, 'derib | job'), true);
  assert.equal(gcd.credited(c, 'deribaux | job'), false);
  assert.equal(gcd.credited({ people: gcd.people('Morris') }, 'dan morris jr'), true, 'whole words inside a longer credit still count');
});

test('the earliest verified edition is the original; a tie between publishers is ambiguous', () => {
  const snapshot = { retrievedAt: '2026-12-03T00:00:00Z', candidates: [
    { id: 'wd-Q1', yr: 0, oldest: 1974 }, { id: 'wd-Q2', yr: 1972, oldest: 1974 }, { id: 'wd-Q7', yr: 2007, oldest: 1997 }, { id: 'wd-Q3', yr: 0 }, { id: 'wd-Q4', yr: 1990 }, { id: 'wd-Q5', yr: 0 },
    { id: 'wd-Q6', yr: 0, oldest: 1988 }], series: {
    'wd-Q1': [{ id: 11, began: 1981, ended: 1984, publisher: 'Carlsen' }, { id: 10, began: 1974, ended: 2006, publisher: 'Le Lombard' }],
    'wd-Q2': [{ id: 20, began: 1974, ended: 2006, publisher: 'Le Lombard' }, { id: 21, began: 2019, ended: 0, current: true, publisher: 'Cinebook' }],
    'wd-Q3': [{ id: 30, began: 1988, ended: 1990, publisher: 'Dupuis' }, { id: 31, began: 1988, ended: 1990, publisher: 'Dargaud' }],
    'wd-Q4': [{ id: 40, began: 1975, ended: 1980, publisher: 'Marvel' }],
    'wd-Q5': [{ id: 50, began: 2001, ended: 2003, publisher: '[unknown]' }],
    // An older same-title series we could not verify may be the original: no year, publisher or status from GCD.
    'wd-Q6': [{ id: 60, began: 1989, ended: 1991, publisher: 'Innovation' }],
    'wd-Q7': [{ id: 70, began: 2007, ended: 2008, publisher: 'Silvester' }] } };
  assert.deepEqual(gcd.plan(snapshot), [
    { id: 'wd-Q1', series: 10, began: 1974, publisher: 'Le Lombard', finished: true },
    { id: 'wd-Q2', series: 20, began: 1974, publisher: 'Le Lombard', finished: false }]);
});

test('only empty fields are filled', () => {
  const m = { began: 1974, publisher: 'Le Lombard', finished: true };
  assert.deepEqual(gcd.fill({ yr: 0, pl: 'Wikidata', st: '' }, m), { yr: 1974, pl: 'Le Lombard', st: 'مكتملة' });
  assert.deepEqual(gcd.fill({ yr: 1972, pl: 'Dupuis', st: 'مستمرة' }, m), {});
  assert.deepEqual(gcd.fill({ yr: 1972, pl: 'Dupuis', st: 'غير معروفة' }, m), { st: 'مكتملة' }, 'a placeholder is not a status');
});

test('candidates are Wikidata comics missing a field, with their creators and stated publisher', () => {
  const rows = [
    { id: 'wd-Q1', type: 'كوميكس', title: 'Duke', yr: 0, pl: 'Wikidata', st: '', auth: 'Yves Huppen, Hermann Huppen', tags: ['western comics'] },
    { id: 'wd-Q2', type: 'كوميكس', title: 'Done', yr: 1990, pl: 'DC', st: 'مكتملة', auth: 'x' },
    { id: 'ol-1', type: 'كوميكس', title: 'Other', yr: 0 }];
  assert.deepEqual(gcd.candidates(rows), [{ id: 'wd-Q1', title: 'Duke', yr: 0, people: ['yves huppen', 'hermann huppen'], publishers: ['western comics'] }]);
});
