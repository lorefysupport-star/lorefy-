'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const meta = require('../tools/enrich-anilist-metadata.cjs');

const series = { id: 10, idMal: 1, status: 'HIATUS', chapters: 120, volumes: 0,
  title: { english: 'Vagabond', romaji: 'Vagabond', native: 'バガボンド' }, synonyms: ['Bagabondo'] };

test('AniList fills only the status, counts and titles a record lacks', () => {
  assert.deepEqual(meta.fill({ title: 'Vagabond', st: 'مستوردة', ch: 0, vol: 0 }, series),
    { st: 'متوقفة', ch: 120, altTitles: ['バガボンド', 'Bagabondo'] }, 'an imported placeholder is not a status; the title is not repeated');
  assert.deepEqual(meta.fill({ title: 'Vagabond', st: 'Finished', ch: 327, vol: 37, altTitles: ['Bagabondo'] }, series), {},
    'what a record already states is kept');
});

test('records are found by AniList id first, and a MyAnimeList id shared by two entries is ambiguous', () => {
  const find = meta.lookup([null, series, { id: 11, idMal: 2 }, { id: 12, idMal: 2 }, { id: 14, idMal: 2 }, { id: 13, idMal: 3 }]);
  assert.equal(find({ anilist: 13, mal: 1 }).id, 13);
  assert.equal(find({ anilist: 0, mal: 1 }).id, 10);
  assert.equal(find({ anilist: 0, mal: 2 }), null);
  assert.deepEqual(meta.candidates([{ id: 'mal-manga-1-x', st: '', ch: 0 }, { id: 'md-1', malId: 1 }, { id: 'anilist-5', st: 'مكتملة', ch: 3, vol: 1, altTitles: ['x'] }])
    .map(c => [c.id, c.mal, c.anilist]), [['mal-manga-1-x', 1, 0]]);
});
