'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const types = require('../tools/fix-comic-types.cjs');

test('comics become manga, manhwa or manhua only on an exact MangaUpdates title with a matching creator', () => {
  const candidate = (id, title, auth) => ({ id, title, auth, base: types.baseTitle(title) });
  const hit = (id, title, type) => ({ id, hit: title, title, type });
  const fixes = types.plan({
    candidates: [candidate('c1', 'Death Note, Vol. 8', 'Tsugumi Ohba'), candidate('c2', 'Usagi Yojimbo', 'Stan Sakai'),
      candidate('c3', 'Wish 1', 'CLAMP'), candidate('c4', 'Monster', 'John Smith'), candidate('c5', 'Mob Psycho 100', 'ONE'),
      candidate('c6', 'Twin Title', ''), candidate('c7', 'カードキャプターさくら 3', ''), candidate('c8', '涼宮ハルヒの憂鬱 2', ''),
      Object.assign(candidate('c9', 'The Strange Case of Dr. Jekyll and Mr. Hyde', 'Robert Louis Stevenson'), { yr: 1875 }),
      candidate('l1', 'Moon boy', 'YoungYou Lee'), candidate('l2', 'Wapsi Square', 'Paul Taylor')],
    searches: {
      'Death Note': [hit('1', 'Death Note', 'Manga'), hit('9', 'Death Note dj - Alias', 'Doujinshi')],
      'Usagi Yojimbo': [hit('2', 'Usagi Yojimbo', 'OEL')],
      'Wish 1': [hit('3', 'Wish', 'Manga')],
      Monster: [hit('4', 'Monster', 'Manga')],
      'Mob Psycho 100': [hit('5', 'Mob Psycho 100', 'Manga')],
      'Twin Title': [hit('6', 'Twin Title', 'Manga'), hit('7', 'Twin Title', 'Manhwa')],
      'カードキャプターさくら 3': [Object.assign(hit('8', 'Cardcaptor Sakura', 'Manga'), { hit: 'カードキャプターさくら' })],
      '涼宮ハルヒの憂鬱 2': [hit('10', '涼宮ハルヒの憂鬱', 'Manga'), hit('11', '涼宮ハルヒの憂鬱', 'Novel')],
      'The Strange Case of Dr. Jekyll and Mr. Hyde': [Object.assign(hit('12', 'The Strange Case of Dr. Jekyll and Mr. Hyde', 'Manhwa'), { year: '2022' })],
      'Moon boy': [hit('13', 'Moon Boy', 'Manhwa')],
      'Wapsi Square': [hit('14', 'Wapsi Square', 'OEL')]
    },
    series: { 1: { authors: ['OHBA Tsugumi', 'OBATA Takeshi'] }, 3: { authors: ['CLAMP'] }, 4: { authors: ['URASAWA Naoki'] }, 5: { authors: ['ONE'] },
      12: { authors: ['Robert Louis Stevenson'] }, 13: { authors: ['LEE Young-You'] }, 14: { authors: ['TAYLOR Paul'] } }
  });
  assert.deepEqual(fixes.filter(f => f.source === 'MangaUpdates').map(f => [f.id, f.to]),
    [['c1', 'مانجا'], ['c3', 'مانجا'], ['c5', 'مانجا'], ['c7', 'مانجا'], ['l1', 'مانهوا'], ['l2', 'كوميكس']],
    'a different creator, an ambiguous type, a same-title light novel and a novel older than its adaptation keep their type; OEL is a comic');
  assert.ok(fixes.some(f => f.id === 'ol-OL1599738W' && f.to === 'رواية'), 'the Cairo Trilogy novels are novels');
});

test('library manga, manhwa and manhua are checked again, except records an earlier run confirmed', () => {
  const rows = [{ id: 'ol-1', type: 'مانجا', title: 'Moon boy' }, { id: 'ol-2', type: 'مانجا', title: 'Naruto 22' },
    { id: 'md-3', type: 'مانجا', title: 'Usagi Drop' }, { id: 'ol-4', type: 'كوميكس', title: 'Batman' }];
  assert.deepEqual(types.candidates(rows, new Set(['ol-2'])).map(c => c.id), ['ol-1']);
});

test('raw catalog parts are rewritten in place, byte-for-byte outside the changed record', () => {
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'lorefy-types-')), 'part.js');
  const rows = [{ id: 'a', type: 'كوميكس' }, { id: 'b', type: 'كوميكس' }];
  fs.writeFileSync(file, '/* source */\nwindow.LorefyMangaData=window.LorefyMangaData||[];\nArray.prototype.push.apply(window.LorefyMangaData,' + JSON.stringify(rows) + ');\n');
  assert.equal(types.rewritePart(file, row => row.id === 'b' && (row.type = 'مانجا')), 1);
  assert.equal(fs.readFileSync(file, 'utf8'), '/* source */\nwindow.LorefyMangaData=window.LorefyMangaData||[];\nArray.prototype.push.apply(window.LorefyMangaData,' +
    JSON.stringify([{ id: 'a', type: 'كوميكس' }, { id: 'b', type: 'مانجا' }]) + ');\n');
  fs.writeFileSync(file, 'Array.prototype.push.apply(window.LorefyMangaData,[]);Array.prototype.push.apply(window.LorefyMangaData,[]);');
  assert.throws(() => types.rewritePart(file, () => false), /Unsupported part format/);
});
