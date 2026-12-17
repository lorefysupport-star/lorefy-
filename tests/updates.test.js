const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const updates = require('../modules/lorefy-updates.js');
const core = require('../modules/lorefy-product-core.js');

test('following an author records a baseline first, then only new and recent works alert', () => {
  assert.deepEqual(updates.diffWorks(null, ['a', 'b']), { known: ['a', 'b'], fresh: [] });
  assert.deepEqual(updates.diffWorks(['a', 'b'], ['a', 'b', 'c']), { known: ['a', 'b', 'c'], fresh: ['c'] });
  const now = Date.UTC(2026, 11, 4);
  assert.equal(updates.recentWork({ yr: 2026 }, now), true);
  assert.equal(updates.recentWork({ yr: 2025 }, now), true);
  assert.equal(updates.recentWork({ yr: 1999 }, now), false, 'an old book found later is not news');
  assert.equal(updates.recentWork({}, now), true);
});

test('chapter checks read the newest numbered chapter and trust only MangaDex entries that link back', () => {
  assert.equal(updates.latestChapter({ data: [{ attributes: { chapter: '1199' } }, { attributes: { chapter: '1200.5' } }, { attributes: { chapter: null } }] }), 1200.5);
  assert.equal(updates.latestChapter({ data: [] }), 0);
  assert.equal(updates.latestChapter(null), 0);
  const uuid = 'a1c7c817-4e59-43b7-9365-09675a149a6f';
  assert.deepEqual(updates.mangaDexRef({ id: 'md-' + uuid }), { md: uuid });
  assert.deepEqual(updates.mangaDexRef({ id: 'mal-manga-13-one-piece' }), { mal: '13' });
  assert.deepEqual(updates.mangaDexRef({ id: 'anilist-30013' }), { al: '30013' });
  assert.equal(updates.mangaDexRef({ id: 'ol-book-1' }), null, 'books have no chapter feed');
  const items = [
    { id: 'b1c7c817-4e59-43b7-9365-09675a149a6f', attributes: { links: { mal: '99' } } },
    { id: uuid, attributes: { links: { mal: '13', al: '30013' } } }
  ];
  assert.equal(updates.pickMangaDex(items, { mal: '13' }), uuid);
  assert.equal(updates.pickMangaDex(items, { al: '30013' }), uuid);
  assert.equal(updates.pickMangaDex(items, { mal: '7' }), '', 'a title match alone is never trusted');
  assert.deepEqual(updates.readingIds({ a: 'أقرأ حالياً', b: 'تم', c: { st: 'أقرأ حالياً' } }, ['d', 'a']), ['a', 'c', 'd']);
});

test('update alerts become bell rows that open the work and never duplicate', () => {
  const list = updates.addAlerts([{ id: 'x' }], [{ id: 'x' }, { id: 'y' }]);
  assert.deepEqual(list.map(a => a.id), ['y', 'x']);
  const [chapter, author] = updates.toRows([
    { id: 'c:w1:12', event: 'new_chapter', workId: 'w1', title: 'One Piece', chapter: 12, ts: 0, read: 0 },
    { id: 'a:k:w2', event: 'author_new_work', workId: 'w 2', name: 'Oda', title: 'New', ts: 0, read: 5 }
  ], 'ar');
  assert.equal(chapter.id, 'upd:c:w1:12');
  assert.equal(chapter.kind, 'update');
  assert.equal(chapter.body, 'صدر الفصل 12');
  assert.equal(chapter.read_at, null);
  assert.equal(author.target_path, '/work/w%202');
  assert.ok(author.read_at);
  const center = require('../modules/lorefy-notification-center.js');
  assert.equal(center.category(chapter), 'updates');
  assert.deepEqual(center.copy(author, 'ar'), { title: 'Oda', body: 'عمل جديد: New' });
  assert.equal(updates.toRows([{ id: 'n', event: 'author_new_work', workId: 'w', name: 'Oda, Eiichiro', title: 'X', ts: 0 }], 'en')[0].title, 'Eiichiro Oda');
});

test('the bell merges update rows for display only; read receipts and paging stay cloud-only', () => {
  const runtime = fs.readFileSync('backend/lorefy-native-runtime.js', 'utf8');
  assert.match(runtime, /function allInboxRows\(\)\{var u=root\.LorefyUpdates;return getInboxRows\(\)\.concat/);
  assert.match(runtime, /if\(root\.LorefyUpdates\)root\.LorefyUpdates\.markRead\(ids\);/);
  assert.match(runtime, /rows:allInboxRows\(\)/);
  assert.match(runtime, /var all=getInboxRows\(\)\.sort/, 'older-page cursor ignores device alerts');
  assert.match(fs.readFileSync('supabase/functions/lorefy-public/index.ts', 'utf8'), /provider === "catalog-mangadex" && url\.searchParams\.has\("feed"\)[\s\S]*?\[0-9a-f\]\{8\}/);
  assert.match(fs.readFileSync('uploads/files/lorefy-app.js', 'utf8'), /\[Ke,Lt\]=useStoredState\("lorefy\.user\.chapterFollows\.v1",\[\]\)/);
});

test('taste match needs three works a side, favors shared favorites and names the shared genre', () => {
  const works = { a: ['Action'], b: ['Action', 'Drama'], c: ['Romance'], d: ['Action'], e: ['Comedy'], f: ['Action'] };
  const byId = id => works[id] ? { id, genres: works[id] } : null;
  assert.equal(core.tasteMatch({ library: { a: 1 } }, { library: { a: 1, b: 1, c: 1 } }, byId), null);
  const match = core.tasteMatch({ library: { a: 1, b: 1, c: 1 }, favorites: ['d'] }, { library: { a: 1, d: 1, e: 1 }, favorites: ['d', 'f'] }, byId);
  assert.deepEqual(match.shared, ['d', 'a']);
  assert.equal(match.genre, 'Action');
  assert.ok(match.score > 50 && match.score <= 100, String(match.score));
  const none = core.tasteMatch({ library: { a: 1, b: 1, d: 1 } }, { library: { c: 1, e: 1, x: 1 } }, byId);
  assert.equal(none.shared.length, 0);
  assert.ok(none.score < 20, String(none.score));
});

test('the banner stays off on the web, without a unit, and over pages; on tab screens it sits above the dock', async () => {
  const calls = [];
  const AdMob = {
    requestConsentInfo: async () => ({ status: 'OBTAINED', canRequestAds: true }), initialize: async () => {},
    showBanner: async options => { calls.push(['show', options]); }, hideBanner: async () => { calls.push(['hide']); },
    addListener: () => {}
  };
  let overlay = null;
  const document = {
    readyState: 'complete', documentElement: { style: { setProperty() {} }, classList: { toggle() {}, remove() {} } },
    querySelector: selector => selector === '.lf-bottom-nav' ? { getBoundingClientRect: () => ({ height: 64, top: 780 }) } : overlay
  };
  const window = { document, innerHeight: 844, Capacitor: { isNativePlatform: () => true, Plugins: { AdMob } } };
  vm.runInNewContext(fs.readFileSync('modules/lorefy-ads.js', 'utf8'), { window });
  assert.equal(window.LorefyAds.syncBanner(), undefined, 'no unit configured: nothing happens');
  window.LOREFY_ADS = { bannerUnit: 'ca-app-pub-test/banner' };
  await window.LorefyAds.syncBanner();
  assert.deepEqual(JSON.parse(JSON.stringify(calls[0])), ['show', { adId: 'ca-app-pub-test/banner', adSize: 'ADAPTIVE_BANNER', position: 'BOTTOM_CENTER', margin: 64, isTesting: false, npa: true }]);
  overlay = {};
  await window.LorefyAds.syncBanner();
  assert.equal(calls[1][0], 'hide');
  overlay = null;
  let attempts = 0;
  AdMob.showBanner = async () => { attempts++; throw new Error('offline'); };
  await window.LorefyAds.syncBanner();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(attempts,1,'an ad failure must not spin in a retry loop');
  window.Capacitor.isNativePlatform = () => false;
  overlay = null;
  assert.equal(window.LorefyAds.syncBanner(), undefined, 'web: never');
});

test('a failed chapter check still records its time, so the next works get their turn', async () => {
  const store = new Map();
  const g = { localStorage: { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, v) },
    dispatchEvent() {}, CustomEvent: class {}, LorefyMangaData: [{ id: 'md-a1c7c817-4e59-43b7-9365-09675a149a6f', title: 'X' }],
    fetch: async () => ({ ok: false, status: 400 }) };
  store.set('lorefy.user.library.v2', JSON.stringify({ 'md-a1c7c817-4e59-43b7-9365-09675a149a6f': 'أقرأ حالياً' }));
  store.set('lorefy.user.chapterWatch.v1', JSON.stringify({ 'md-a1c7c817-4e59-43b7-9365-09675a149a6f': { last: 7, at: 0 } }));
  const source = fs.readFileSync('modules/lorefy-updates.js', 'utf8');
  const sandbox = { module: { exports: {} }, require, globalThis: g };
  vm.runInNewContext(source.replace("typeof window !== 'undefined' ? window : globalThis", 'globalThis'), sandbox);
  await sandbox.module.exports.checkChapters(1e9);
  assert.deepEqual(JSON.parse(store.get('lorefy.user.chapterWatch.v1'))['md-a1c7c817-4e59-43b7-9365-09675a149a6f'], { last: 7, at: 1e9 });
});

test('taste match is symmetric, ignores abandoned and planned titles, and falls back to overlap for sparse genres',()=>{
  const a={library:{a:'تم القراءة',b:'reading',c:'قائمة الأمنيات',d:'توقف نهائي'},favorites:['a','a']};
  const b={library:{a:1,b:1,c:1,d:1}};
  const byId=id=>({genres:id==='a'?['Drama']:['الأكثر شيوعا']});
  assert.equal(core.tasteMatch(a,b,byId),null);
  a.favorites.push('c');
  const match=core.tasteMatch(a,b,byId);
  assert.deepEqual(match.shared,['a','c','b']);
  assert.equal(match.genreScore,null);
  assert.equal(match.score,86);
  assert.equal(core.tasteMatch(b,a,byId).score,match.score);
});
