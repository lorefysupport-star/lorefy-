'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const shot = require('../modules/lorefy-profile-shot.js');
const read = file => fs.readFileSync(file, 'utf8');

test('styles keep the phone size when the page is drawn as one long picture', () => {
  const env = { width: 400, height: 800, matches: query => query === '(max-width: 430px)' };
  assert.equal(shot.settle(':root { --a: 1px; }', env), '[data-shot-root] { --a: 1px; }');
  assert.equal(shot.settle('@media (max-width: 430px) { a { top: 0; } }', env), '@media all{ a { top: 0; } }');
  assert.equal(shot.settle('@media (min-width: 900px) { a { top: 0; } }', env), '@media not all{ a { top: 0; } }');
  assert.equal(shot.settle('a { height: calc(50svh - 10vw); width: 1.5vh; }', env), 'a { height: calc(400px - 40px); width: 12px; }');
});

test('the picture is sharp and never larger than an iPhone canvas allows', () => {
  assert.equal(shot.scaleFor(390, 2000, 3), 3);
  assert.equal(shot.scaleFor(390, 2000, 1), 2);
  for (const height of [2000, 6000, 30000]) {
    const scale = shot.scaleFor(430, height, 3);
    assert.ok(430 * scale * height * scale <= 16777216, String(height));
  }
});

test('the profile offers the full picture in both languages and every asset is registered', () => {
  const app = read('uploads/files/lorefy-app.js');
  assert.match(app, /className:"lf-profile-shot"[^}]*uiText\(W,"صورة للملف كامل","Full profile picture"\)[^}]*LorefyProfileShot\.open\(\)/);
  for (const file of ['index.html', 'sw.js'])
    for (const asset of ['modules/lorefy-profile-shot.js', 'modules/lorefy-profile-shop.js', 'styles/lorefy-profile-refined.css', 'styles/lorefy-share-composer.css', 'uploads/files/lorefy-app.js'])
      assert.ok(read(file).includes(asset + '?v=' + (asset==='uploads/files/lorefy-app.js' ? '20261220-android-discord-01' : ['modules/lorefy-profile-shop.js','styles/lorefy-profile-refined.css'].includes(asset) ? '20261214-interface-01' : '20261214-share-03')), file + ' ' + asset);
  // Outside the layer the shared button rule wins and a finger drag is cut short.
  assert.match(read('styles/lorefy-share-composer.css'), /@layer lorefy-export\{\s*\.lf-shot-sheet \.lf-shot-edge\{touch-action:none!important/);
  // The Premium row sells to the reader; it has no place in a picture they share.
  assert.match(app, /className:"lf-profile-premium",onClick:Yt/);
  // The page frame is redrawn at full height from the name the profile leaves on it.
  assert.match(read('modules/lorefy-profile-shop.js'), /dataset\.frameArt=pagePack\.artId/);
});

test('the reader resizes the picture by shape or by pulling an edge', () => {
  const whole = { left: 0, top: 0, right: 1, bottom: 1 }, tall = 5;
  const shape = box => (box.right - box.left) / ((box.bottom - box.top) * tall);
  for (const [ratio, top] of [[9 / 16, 0], [4 / 5, .5], [1, .99]]) {
    const box = shot.fit(ratio, top, tall);
    assert.ok(Math.abs(shape(box) - ratio) < 1e-9 && box.top >= 0 && box.bottom <= 1 + 1e-9);
  }
  // A profile shorter than the shape keeps its height and loses the sides.
  assert.ok(Math.abs((shot.fit(9 / 16, 0, 1).right - shot.fit(9 / 16, 0, 1).left) - 9 / 16) < 1e-9);
  assert.deepEqual(shot.drag(whole, 'top', .4, false, tall), { ...whole, top: .4 });
  assert.ok(shot.drag(whole, 'top', 2, false, tall).top < 1, 'an edge never crosses the other one');
  assert.ok(shot.drag(whole, 'right', -1, false, tall).right > 0);
  const square = shot.fit(1, 0, tall), moved = shot.drag(square, 'bottom', .7, true, tall);
  assert.ok(Math.abs(shape(moved) - 1) < 1e-9 && Math.abs(moved.bottom - .7) < 1e-9);
});
