'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const policy = require('../modules/lorefy-catalog-policy');

function runQuality(records) {
  const scope = { window: { LorefyMangaData: records } };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'uploads', 'lorefy-catalog-quality.js'), 'utf8'), scope);
  return records;
}

test('manhua is its own format, separate from Korean manhwa', () => {
  const [old, korean] = runQuality([
    { id: 'mal-manhua-1', type: 'مانهوا صيني', synopsis: '«Douluo» مانهوا صينية من إبداع Tang.' },
    { id: 'mal-manhwa-1', type: 'مانهوا', synopsis: '«Tower» مانهوا من إبداع SIU.' }
  ]);
  assert.equal(old.type, 'مانها');
  assert.equal(old.synopsis, '«Douluo» مانها صينية من إبداع Tang.');
  assert.equal(korean.type, 'مانهوا');
  assert.equal(korean.synopsis, '«Tower» مانهوا من إبداع SIU.');
});

test('unknown publication status stays empty instead of becoming completed', () => {
  const rows = runQuality(['مستوردة', 'undefined', 'unknown', 'completed', 'ongoing', 'cancelled', 'مكتمل', 'مستمر'].map((st, i) => ({ id: 'x' + i, st })));
  assert.deepEqual(rows.map(w => w.st), ['', '', '', 'مكتملة', 'مستمرة', 'متوقفة', 'مكتملة', 'مستمرة']);
});

test('invented reading counters and curated scores are removed, sourced scores are attributed', () => {
  const [mal, curated, anilist] = runQuality([
    { id: 'mal-manga-19-monster', r: 4.6, rSrc: '', pop: 69018, weeklyReads: 9000, listAdds: 800 },
    { id: 'n-dune', r: 4.4, pop: 28331, baseRatings: 120000, weeklyReads: 40000 },
    { id: 'anilist-86508', r: 3.6, rSrc: '' }
  ]);
  assert.equal(mal.rSrc, 'MyAnimeList');
  assert.equal(mal.r, 4.6);
  assert.equal(mal.weeklyReads, 0);
  assert.equal(mal.listAdds, 0);
  assert.equal(curated.r, 0);
  assert.equal(curated.pop, 0);
  assert.equal(curated.baseRatings, 0);
  assert.equal(anilist.rSrc, 'AniList');
});

test('catalogued books, novels and comics reach discovery only with documented, non-adult subjects', () => {
  const book = { id: 'ol-1', type: 'رواية', sourceCoverUrl: 'https://covers.openlibrary.org/b/id/1-L.jpg', genres: ['Fantasy', 'Young adult fiction'] };
  assert.equal(policy.isDiscoveryEligible(book), true);
  assert.equal(policy.isDiscoveryEligible({ ...book, genres: [] }), false);
  assert.equal(policy.isDiscoveryEligible({ ...book, sourceCoverUrl: '' }), false);
  assert.equal(policy.isDiscoveryEligible({ ...book, genres: ['Fantasy', 'Erotic comic books, strips'] }), false);
  assert.equal(policy.isDiscoveryEligible({ ...book, genres: ['Sexual behavior'] }), false);
  assert.equal(policy.isDiscoveryEligible({ ...book, genres: ['Adult'] }), false);
  assert.equal(policy.isDiscoveryEligible({ ...book, type: 'لايت نوفل' }), false);
  assert.equal(policy.isDiscoveryEligible({ ...book, isAdult: true }), false);
});

test('FreeWebNovel keeps only bibliographic facts: no cover, platform label or listing text', () => {
  const [work] = runQuality([{ id: 'fwn-novel-x', title: 'X', auth: 'Y', ch: 120, pl: 'FreeWebNovel',
    sourceCoverUrl: 'https://freewebnovel.com/files/article/image/1/1/1s.jpg', synopsis: 'Completed web novel listed on FreeWebNovel with 120 chapters.' }]);
  assert.equal(work.sourceCoverUrl, '');
  assert.equal(work.pl, '');
  assert.equal(work.synopsis, '');
  assert.equal(work.ch, 120);
});

test('Jarir store photos are not shown as covers', () => {
  const [work] = runQuality([{ id: 'jarir-214569', title: 'هاري بوتر', sourceCoverUrl: 'https://ak-asset.jarir.com/akeneo-prod/asset/m1images/2/1/214569.jpeg' }]);
  assert.equal(work.sourceCoverUrl, '');
  assert.equal(work.title, 'هاري بوتر');
});

test('provider chapter metadata supplies the publication status, but piracy listings do not', () => {
  const chapters = {
    'mal-manga-656-vagabond': { status: 'On Hiatus', source: 'Jikan / MyAnimeList' },
    'mal-manga-1-monster': { status: 'Finished', source: 'Jikan / MyAnimeList' },
    'fwn-novel-x': { status: 'مكتملة', source: 'FreeWebNovel metadata' }
  };
  const scope = { window: { LorefyMangaData: [
    { id: 'mal-manga-656-vagabond', st: 'مستمرة' },
    { id: 'mal-manga-1-monster', st: '' },
    { id: 'fwn-novel-x', st: 'مستوردة' }
  ], LorefyChapterData: chapters } };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'uploads', 'lorefy-catalog-quality.js'), 'utf8'), scope);
  assert.deepEqual(scope.window.LorefyMangaData.map(w => w.st), ['متوقفة', 'مكتملة', '']);
});
