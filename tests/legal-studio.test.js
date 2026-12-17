const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const crypto = require('node:crypto');
const path = require('node:path');
const design = require('../modules/lorefy-design-system');
const root = path.resolve(__dirname, '..');
const read = name => fs.readFileSync(path.join(root, name), 'utf8');
const source = 'modules/lorefy-legal.js';
const api = fs.existsSync(path.join(root, source)) ? require('../modules/lorefy-legal') : {};
const hashes = {
  'privacy-policy': 'd73bb4ef6a29ef037abefcae94e717ac27c0bda0ed9e6bc8145209e941347f01',
  'terms': 'f2213d92bda5c40c549462806a8392953f2f54ebd3b433abca58b7c51ae459be',
  'support': 'e63b5b134050efd289679baf119d6855a91e94b79c1de3ed28026666abe97f8c',
  'community-guidelines': 'e3a5590440e81fa247b116443f491281ecb9b3443a6e91dbd34ba193919e2f54'
};
for (const [name, hash] of Object.entries(hashes)) test(`${name} keeps the pinned release article and date`, () => {
  const article = read(name + '.html').match(/<article[\s\S]*?<\/article>/)[0].replace(/\r\n/g, '\n');
  assert.equal(crypto.createHash('sha256').update(article).digest('hex'), hash);
});
for (const name of Object.keys(hashes)) test(`${name} loads shared theme before styles and progressive navigation`, () => {
  const html = read(name + '.html');
  assert.ok(html.indexOf('modules/lorefy-design-system.js?') >= 0);
  assert.ok(html.indexOf('modules/lorefy-legal.js?') < html.indexOf('styles/lorefy-legal.css?'));
  assert.match(html, /lorefy-legal\.(?:css|js)\?v=20261028-legal-studio-v1/);
  assert.match(html, /<details class="legal-en" lang="en" dir="ltr">/);
  assert.match(html, /class="legal-skip" href="#legal-article"/);
  assert.match(html, /<html lang="ar" dir="rtl">/);
});
const url = 'http://127.0.0.1:8796/privacy-policy.html';
test('legal navigation preserves only known app preview flags through linked documents', () => {
  const ctx = api.navigation(url, 'http://127.0.0.1:8796/phone-preview.html?preview=demo&demo=ready&route=home&adaptive=1&decorationLab=1&token=secret');
  assert.equal(ctx.back, 'phone-preview.html?route=profile&preview=demo&demo=ready&adaptive=1&decorationLab=1');
  assert.equal(ctx.query, '?entry=phone&preview=demo&demo=ready&adaptive=1&decorationLab=1');
  assert.deepEqual(api.navigation(url + ctx.query, 'http://127.0.0.1:8796/terms.html'), ctx);
});
test('external, unrelated and path-spoofed referrers cannot change the app return target', () => {
  for (const ref of ['https://evil.test/phone-preview.html?preview=demo', 'http://127.0.0.1:8796/other.html', 'http://127.0.0.1:8796/other/phone-preview.html']) {
    assert.equal(api.navigation(url, ref).back, 'index.html?route=profile');
  }
  assert.equal(api.navigation(url + '?entry=https://evil.test&preview=evil&demo=wrong&next=https://evil.test', '').back, 'index.html?route=profile');
});
test('legal return paths work below a subdirectory and the native app origin', () => {
  assert.equal(api.navigation('capacitor://localhost/privacy-policy.html?entry=phone', '').back, 'phone-preview.html?route=profile');
  assert.equal(api.navigation('http://localhost/app/privacy-policy.html', 'http://localhost/app/index.html?adaptive=1').back, 'index.html?route=profile&adaptive=1');
});
for (const mode of ['dark', 'light', 'pink', 'custom-dark-207b69', 'custom-light-a53662']) test(`legal page reads ${mode} without writing preferences`, () => {
  const style = {}, attrs = {}, storage = {getItem: () => mode, setItem: () => assert.fail('read-only')};
  const result = api.applyTheme({style:{setProperty:(key,value) => style[key] = value}, setAttribute:(key,value) => attrs[key] = value}, design, storage);
  assert.equal(result, design.normalizeMode(mode)); assert.equal(attrs['data-legal-theme'], design.normalizeMode(mode));
  assert.equal(style['--ui-bg'], design.tokens(mode)['--ui-bg']);
  assert.equal(style['--ui-glass-fill'], design.tokens(mode)['--ui-glass-fill']);
});
test('blocked local storage keeps the document readable with a safe default', () => {
  assert.equal(api.applyTheme({style:{setProperty:()=>{}},setAttribute:()=>{}}, design, {getItem:()=>{throw Error('blocked');}}), 'dark');
});
test('legal styles retain semantic glass, readable content and keyboard/touch layout', () => {
  const css = read('styles/lorefy-legal.css');
  for (const value of ['--ui-bg','--ui-ink','--ui-glass-fill','--ui-glass-backdrop','focus-visible','safe-area-inset-top','scroll-margin-top','overflow-wrap: anywhere','min-height: 44px']) assert.ok(css.includes(value), value);
  assert.doesNotMatch(css, /font-size:\s*clamp\(/);
});
test('legal offline core contains current styles, navigation and all linked policy pages', () => {
  const sw = read('sw.js');
  assert.ok(sw.includes('./modules/lorefy-legal.js?v=20261028-legal-studio-v1'));
  assert.ok(sw.includes('./styles/lorefy-legal.css?v=20261205-local-fonts-v1'));
  assert.ok(sw.includes('./community-guidelines.html'));
  assert.match(sw, /const CACHE = 'lorefy-v\d+-/);
});

test('catalog credits and a private rights contact are available in both support surfaces', () => {
  assert.ok(read('terms.html').includes('href="support.html#catalog-rights"'));
  const section = read('support.html').match(/<section id="catalog-rights">[\s\S]*?<\/section>/)[0];
  assert.ok(read('supabase/functions/lorefy-public/index.ts').replace(/\r/g, '').includes(section.replace(/\r/g, '')));
  assert.ok(section.includes('mailto:lorefysupport@gmail.com?subject=Lorefy%20content%20rights'));
  assert.ok(section.includes('lang="en"'));
  for (const credit of ['Open Library', 'Google Books', 'BookBrainz', 'VIZ Media', 'Webnovel', 'مكتبة جامعة الاستقلال', 'AniList', 'MangaDex', 'MangaUpdates', 'Kitsu', 'Tenrai', 'MyAnimeList', 'Grand Comics Database', 'RanobeDB', 'Fandom', 'Wikipedia', 'OpenITI', 'KITAB', 'هنداوي', 'الهيئة العامة للاستعلامات']) {
    assert.ok(section.includes('>' + credit + '<') || section.includes('مؤسسة ' + credit + '<'), credit);
  }
});
