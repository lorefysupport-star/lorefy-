'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const read = file => fs.readFileSync(file, 'utf8');

test('the app-wide reset stays in the weakest cascade layer so layered spacing survives', () => {
  assert.match(read('uploads/files/lorefy-app.js'), /@layer lorefy-reset\{\*,\*::before,\*::after\{/);
  const first = read('index.html').match(/<link rel="stylesheet" href="([^"?]+)/)[1];
  assert.equal(first, 'styles/lorefy-ios-controls.css');
  const css = read(first);
  // Screen owner sheets (lorefy-screens) are declared with the reset, so their important rules outrank every later layer.
  assert.ok(css.indexOf('@layer lorefy-reset, lorefy-screens;') >= 0 && css.indexOf('@layer lorefy-reset, lorefy-screens;') < css.indexOf('@layer lorefy-ios-controls'));
});

test('type tokens meet the iOS 11pt floor on an unscaled root', () => {
  const css = read('styles/lorefy-design-system.css');
  const sizes = [...css.matchAll(/--type-\w+:\s*([\d.]+)rem/g)].map(m => m[1] * 16);
  assert.equal(sizes.length, 8);
  assert.ok(Math.min(...sizes) >= 11);
  assert.match(css, /--ui-font:\s*-apple-system/);
  assert.doesNotMatch(css.match(/:root,\s*\.lf-app\.lf-app\.lf-app,\s*\.lf-auth \{[^}]*\}/)[0], /font-size/);
});

test('DOM maintenance never infers a selected state from a retired accent colour', () => {
  assert.doesNotMatch(read('modules/lorefy-growth-features.js'), /123,47,214|#7b2fd6/);
});
