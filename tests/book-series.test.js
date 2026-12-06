'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { plan, ordinal } = require('../tools/import-wikidata-series.cjs');
const series = require('../modules/lorefy-book-series');

const detail = (x, en, extra) => Object.assign({ x, type: 'Q7725634', en, auth: 'Brandon Sanderson', date: '2006-07-17T00:00:00Z' }, extra);
const snapshot = {
  core: [
    { w: 'Q1', s: 'Q100', ord: '1', genre: 'Fantasy' }, { w: 'Q2', s: 'Q100', ord: '2', genre: 'Fantasy' },
    { w: 'Q3', s: 'Q100', ord: 'Book Three', genre: 'Fantasy' }, { w: 'Q4', s: 'Q100', ord: '3', genre: 'Fantasy' },
    { w: 'Q5', s: 'Q100', ord: '4', genre: 'Fantasy' },
    { w: 'Q6', s: 'Q300', ord: '1', genre: 'Fantasy' }, { w: 'Q7', s: 'Q300', ord: '2', genre: 'Fantasy' }
  ],
  details: [
    detail('Q1', 'The Final Empire', { ol: 'OL1W', award: 'Q255032' }),
    detail('Q2', 'The Well of Ascension', { ol: 'OL2W', ar: 'بئر الصعود' }),
    detail('Q3', 'The Hero of Ages'),
    detail('Q4', 'The Final Empire', { type: 'Q11424' }),
    detail('Q5', 'The Alloy of Law', { ol: 'OL5W' }),
    detail('Q6', 'Land of the Lustrous, Volume 1', { auth: 'Haruko Ichikawa' }),
    detail('Q7', 'Spice Wolf', { auth: 'Isuna Hasekura' }),
    { x: 'Q100', type: 'Q1667921', en: 'Mistborn', ar: 'مولود الضباب' }
  ],
  openLibrary: { docs: { OL9W: { key: '/works/OL9W', cover_i: 77, subject: ['Magic', 'Fantasy fiction'] } }, redirect: { OL5W: 'OL9W' } }
};
const catalog = [
  { id: 'ol-OL1W', title: 'The Final Empire', auth: 'Brandon Sanderson', yr: 2006, type: 'رواية', sourceCoverUrl: 'https://covers.openlibrary.org/b/id/1-L.jpg' },
  { id: 'n-well', title: 'The Well of Ascension', auth: 'Brandon Sanderson', yr: 2007, type: 'رواية' },
  { id: 'ln-spice', title: 'Spice Wolf', auth: 'Isuna Hasekura', yr: 2006, type: 'لايت نوفل' }
];

test('series import matches catalog works, adds the missing books and keeps only numeric order', () => {
  const result = plan(snapshot, catalog);
  assert.deepEqual(result.series.Q100[2].map(e => [e[0], e[1]]), [[1, 'ol-OL1W'], [2, 'n-well'], [4, 'wd-Q5']]);
  assert.deepEqual(result.series.Q100.slice(0, 2), ['Mistborn', 'مولود الضباب']);
  assert.deepEqual(result.newRows.map(w => w.id), ['wd-Q3', 'wd-Q5'], 'film Q4, a manga volume and a light novel are left out; Q3 has no numeric order');
  assert.equal(result.series.Q300, undefined);
  const added = result.newRows.find(w => w.id === 'wd-Q5');
  assert.equal(added.sourceCoverUrl, 'https://covers.openlibrary.org/b/id/77-L.jpg', 'merged Open Library work is followed');
  assert.deepEqual(added.genres, ['Fantasy', 'Magic']);
  assert.equal(added.sourceLicense, 'CC0');
  assert.deepEqual(result.awards, { 'ol-OL1W': ['hugo'] });
  assert.deepEqual(result.arabic, { 'n-well': 'بئر الصعود' });
  assert.equal(ordinal('2.5'), 2.5);
  assert.equal(ordinal('Book 2'), null);
});

test('work page shows the longest series, marks the current and next book, and lists awards', () => {
  const data = { series: {
    Q100: ['Mistborn', 'مولود الضباب', [[1, 'a', 'One', 2006, ''], [2, 'b', 'Two', 2007, ''], [3, 'c', 'Three', 2008, '']], ''],
    Q200: ['Era One', '', [[1, 'b', 'Two', 2007, ''], [2, 'c', 'Three', 2008, '']]]
  }, awards: { old: ['hugo'] }, arabic: {} };
  const info = series.lookup(data, { id: 'b', _catalogMergedIds: ['old'] }, {});
  assert.equal(info.id, 'Q100');
  assert.equal(info.current, 'b');
  assert.deepEqual(info.awards, ['hugo']);
  assert.equal(series.lookup(data, { id: 'missing' }, {}), null);
  data.series.Q100[3] = 'Brandon Sanderson';
  const curated = series.lookup(Object.assign({}, data), { id: 'n-mistborn', title: 'Mistborn: Two', auth: 'Brandon Sanderson' }, {});
  assert.equal(curated.current, 'b', 'a curated "Series: Book" copy finds its place');
  assert.equal(series.lookup(Object.assign({}, data), { id: 'x', title: 'Two', auth: 'Someone Else' }, {}), null);
  assert.equal(series.lookup(data, { id: 'new' }, { old: 'new' }).awards[0], 'hugo', 'aliases of merged works are honored');
});

test('generated series catalog only points at works that exist in the catalog', () => {
  const root = path.join(__dirname, '..');
  const scope = { window: {} };
  vm.runInNewContext(fs.readFileSync(path.join(root, 'uploads', 'lorefy-series-catalog.js'), 'utf8'), scope);
  const data = scope.window.LorefySeriesCatalog;
  const dir = path.join(root, 'uploads', 'catalog-runtime');
  const ids = new Set(fs.readdirSync(dir).filter(n => /part\d+\.json$/.test(n)).flatMap(n => JSON.parse(fs.readFileSync(path.join(dir, n), 'utf8')).map(w => String(w.id))));
  const entries = Object.values(data.series).flatMap(s => s[2]);
  assert.ok(Object.keys(data.series).length > 300);
  assert.deepEqual(entries.filter(e => !ids.has(e[1])), []);
  assert.deepEqual(Object.keys(data.awards).filter(id => !ids.has(id)), []);
  for (const s of Object.values(data.series)) assert.ok(s[2].length >= 2 && s[2].every((e, i, all) => !i || all[i - 1][0] < e[0]));
  const shelves = JSON.parse(fs.readFileSync(path.join(root, 'uploads', 'lorefy-book-shelves.json'), 'utf8'));
  assert.ok(shelves.some(w => w.seriesFirst) && shelves.some(w => w.awards));
  assert.deepEqual(shelves.filter(w => !ids.has(String(w.id)) || !w._discoveryEligible || !w.sourceCoverUrl), [], 'Explore shelves hold only eligible works with covers');
});

test('comic publisher browsing lists eligible comics with covers, without later volumes', () => {
  const root = path.join(__dirname, '..');
  const dir = path.join(root, 'uploads', 'catalog-runtime');
  const byId = new Map(fs.readdirSync(dir).filter(n => /part\d+\.json$/.test(n)).flatMap(n => JSON.parse(fs.readFileSync(path.join(dir, n), 'utf8'))).map(w => [String(w.id), w]));
  const publishers = JSON.parse(fs.readFileSync(path.join(root, 'uploads', 'lorefy-comic-publishers.json'), 'utf8'));
  assert.ok(['marvel', 'dc', 'image', 'dupuis'].every(key => publishers.some(p => p[0] === key)));
  for (const [key, , cover, workIds] of publishers) {
    assert.ok(workIds.length >= 6 && cover, key);
    assert.deepEqual(workIds.filter(id => { const w = byId.get(String(id)); return !w || w.type !== 'كوميكس' || !w._discoveryEligible || !w.sourceCoverUrl || w.vol > 1 && w.catalogLevel === 'volume'; }), [], key);
  }
  const studio = fs.readFileSync(path.join(root, 'modules', 'lorefy-explore-studio.js'), 'utf8');
  assert.match(studio, /ناشرو الكوميكس/);
  assert.match(studio, /loader\.loadWorks\(entry\[3\]\)/, 'a publisher opens its works by id');
});

test('Open Library popular import adds vetted genre novels and links Gutenberg texts', () => {
  const popular = require('../tools/import-openlibrary-popular.cjs');
  const doc = (key, title, extra) => Object.assign({ key: '/works/' + key, title, author_name: ['A. Writer'], first_publish_year: 1990, cover_i: 5, edition_count: 9, subject: ['Fantasy fiction'] }, extra);
  const result = popular.plan({ results: [
    { genre: 'Fantasy', docs: [
      doc('OL1W', 'Known Book', { id_project_gutenberg: ['900', '84'] }), doc('OL2W', 'New Book', { ratings_count: 40, ratings_average: 4.123 }),
      doc('OL3W', 'Fresh Hype', { first_publish_year: 2024, edition_count: 1 }), doc('OL4W', 'Drawn Tale', { subject: ['Graphic novels'] }),
      doc('OL5W', 'Verse', { subject: ['Poetry'] }), doc('OL6W', 'コーヒー')
    ] },
    { genre: '', docs: [doc('OL7W', 'Gutenberg Only', { id_project_gutenberg: ['5'] })] }
  ] }, [{ id: 'n-known', title: 'Known Book', auth: 'A. Writer', type: 'رواية' }]);
  assert.deepEqual(result.newRows.map(w => w.id), ['ol-OL2W'], 'old hit, unvetted 2024 book, graphic novel, poetry, non-Latin title and nonfiction Gutenberg-only are left out');
  assert.equal(result.newRows[0].r, 4.12);
  assert.equal(result.newRows[0].rSrc, 'Open Library');
  assert.deepEqual(result.freeReads, { 'n-known': 84 }, 'the lowest Gutenberg number is the original upload');
  assert.equal(series.gutenbergFor({ works: { old: 84 } }, { id: 'new' }, { old: 'new' }), 84);
  assert.equal(series.gutenbergFor(null, { id: 'x', gutenberg: 11 }, {}), 11);
});

test('Open Library breadth pass types nonfiction as books and standalone graphic novels as comics', () => {
  const popular = require('../tools/import-openlibrary-popular.cjs');
  const doc = (key, title, subject, extra) => Object.assign({ key: '/works/' + key, title, author_name: ['B. Author'], first_publish_year: 2001, cover_i: 9, edition_count: 6, readinglog_count: 40, subject }, extra);
  // Older snapshots carry only the query text on each page; the query list holds the type.
  const queries = [{ type: 'كتاب', q: 'subject:"psychology"' }, { type: 'كوميكس', q: 'subject:"graphic_novels"' }, { type: 'رواية', q: 'subject:"thriller"' }];
  const result = popular.plan({ queries, results: [
    { q: queries[0].q, genre: 'Psychology', docs: [doc('OL11W', 'Thinking Clearly', ['Psychology', 'Decision making']), doc('OL12W', 'A Mind Novel', ['Psychological fiction']),
      doc('OL13W', 'Course Reader', ['Psychology'], { readinglog_count: 0 })] },
    { q: queries[1].q, genre: 'Graphic Novel', docs: [doc('OL21W', 'Maus', ['Graphic novels', 'Holocaust']), doc('OL22W', 'Saga, Vol. 2', ['Graphic novels']),
      doc('OL23W', 'Pluto', ['Graphic novels', 'Manga']), doc('OL24W', 'Old Comic', ['Comic books, strips, etc']), doc('OL25W', 'The Law of Heroes', ['Superheroes', 'Law'])] },
    { q: queries[2].q, genre: 'Thriller', docs: [doc('OL11W', 'Thinking Clearly', ['Psychology'])] }
  ] }, [{ id: 'ol-comics-works-ol24w', title: 'Old Comic', auth: 'B. Author', type: 'كوميكس' }]);
  assert.deepEqual(result.newRows.map(w => [w.id, w.type, w.genres[0]]), [['ol-OL11W', 'كتاب', 'Psychology'], ['ol-OL21W', 'كوميكس', 'Graphic Novel']],
    'fiction is not a book, an unread course book is left out, a book about superheroes is not a comic, numbered volumes and manga are not loose comics, an existing comic id is not imported twice, the first query decides the type');
});

test('comic volumes are numbered from their titles, grouped under the Wikidata series and shown on the series page', () => {
  const volumes = require('../tools/import-openlibrary-comic-volumes.cjs');
  assert.equal(volumes.volumeOf('Saga', 'Saga, Volume Five'), 5);
  assert.equal(volumes.volumeOf('Lucky Luke', 'Lucky Luke, tome 34'), 34);
  assert.equal(volumes.volumeOf('X-Men', 'X-Men: Vol. 3'), 3);
  assert.equal(volumes.volumeOf('Y: The Last Man', 'Y The Last Man, Vol. 4'), 4);
  for (const title of ['SAGA #58', 'Saga, Compendium One', 'Saga of the Swamp Thing, Vol. 2', 'Saga nº 09']) assert.equal(volumes.volumeOf('Saga', title), 0, title);
  const doc = (key, title, extra) => Object.assign({ key: '/works/' + key, title, author_name: ['Brian K. Vaughan'], cover_i: 7, edition_count: 3, first_publish_year: 2012 }, extra);
  const result = volumes.plan({ series: [{ id: 'Q1', title: 'Saga', author: 'Brian K. Vaughan' }], results: [{ series: 'Q1', docs: [
    doc('OL1W', 'Saga, Vol. 1'), doc('OL2W', 'SAGA - Tome 1', { edition_count: 1 }), doc('OL3W', 'Saga, Volume Two', { cover_i: 0 }),
    doc('OL4W', 'Saga, Book Two'), doc('OL5W', 'Saga, Vol. 3')
  ] }] }, [{ id: 'wd-Q1', title: 'Saga', type: 'كوميكس', genres: ['Comics', 'Science Fiction'], pl: 'Image Comics' }, { id: 'ol-OL5W', title: 'Saga, Vol. 3', type: 'كوميكس' }]);
  assert.deepEqual(result.series.Q1[2].map(e => [e[0], e[1]]), [[1, 'ol-OL1W'], [3, 'ol-OL5W']], 'the most-published edition wins, coverless new volumes and Book hardcovers are left out');
  assert.deepEqual(result.newRows.map(w => [w.id, w.vol, w.pl, w.genres.join()]), [['ol-OL1W', 1, 'Image Comics', 'Comics,Science Fiction']]);
  const data = { series: result.series, awards: {} };
  const own = series.lookup(data, { id: 'wd-Q1', wikidataId: 'Q1', title: 'Saga', auth: 'Brian K. Vaughan', type: 'كوميكس' }, {});
  assert.equal(own.id, 'Q1');
  assert.equal(own.current, null);
});

test('Open Library bestsellers: nonfiction stays a book and the bestseller query types each work from its subjects', () => {
  const popular = require('../tools/import-openlibrary-popular.cjs');
  const doc = (key, title, subject) => ({ key: '/works/' + key, title, author_name: ['C. Writer'], first_publish_year: 2018, cover_i: 9, edition_count: 40, readinglog_count: 500, subject });
  const queries = [{ type: 'كتاب', q: 'subject:"biography"' }, { type: 'auto', q: 'subject:"new york times bestseller"' }, { type: 'رواية', q: 'language:ara subject:fiction' }];
  const result = popular.plan({ queries, results: [
    { q: queries[0].q, genre: 'Biography', docs: [doc('OL31W', 'Educated', ['Biography', 'nyt:combined-print-and-e-book-nonfiction=2018-03-11'])] },
    { q: queries[1].q, genre: 'Bestseller', docs: [doc('OL32W', 'Lessons', ['Fiction, general', 'New York Times bestseller']), doc('OL33W', 'Habits', ['Self-help techniques', 'New York Times bestseller'])] },
    { q: queries[2].q, genre: 'Arabic', docs: [doc('OL34W', 'The Old Man and the Sea', ['Sea stories', 'Fiction'])] }
  ] }, []);
  assert.deepEqual(result.newRows.map(w => [w.id, w.type]), [['ol-OL31W', 'كتاب'], ['ol-OL32W', 'رواية'], ['ol-OL33W', 'كتاب'], ['ol-OL34W', 'رواية']],
    'a nonfiction tag is not fiction; a Latin title from the Arabic query is kept without the Arabic genre');
  assert.ok(!result.newRows.find(w => w.id === 'ol-OL34W').genres.includes('Arabic'));
});
