'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

test('home Apple redesign stylesheet owns lorefy-screens layer and removes tilted friend cards', () => {
  const css = read('styles/lorefy-home-apple.css');
  assert.match(css, /@layer lorefy-screens\s*\{/);
  assert.match(css, /\.lf-friend-item[\s\S]*?transform:\s*none\s*!important/);
  assert.match(css, /\.lf-hr-chart-column[\s\S]*?border-radius:\s*24px\s*!important/);
  assert.match(css, /\.lf-bottom-nav[\s\S]*?border-radius:\s*999px\s*!important/);
  assert.match(css, /@media\s*\(prefers-reduced-transparency:\s*reduce\)/);
  assert.match(css, /@media\s*\(prefers-reduced-motion:\s*reduce\)/);
});

test('community Apple redesign covers sub-screens (review detail, topic, reader discovery, edit, undo)', () => {
  const css = read('styles/lorefy-community-apple.css');
  for (const selector of [
    '.lf-review-detail .lf-review-detail-header',
    '.lf-community-topic .lf-topic-compose',
    '.lf-community-profile-posts > section',
    '.lf-reader-discovery-page .lf-reader-inline-row',
    '.lf-community-edit > section',
    '.lf-community-undo'
  ]) {
    assert.ok(css.includes(selector), 'Missing selector: ' + selector);
  }
});

test('home Apple redesign stylesheet is loaded by index.html and precached in sw.js', () => {
  const index = read('index.html');
  const sw = read('sw.js');
  assert.ok(index.includes('styles/lorefy-home-apple.css?v=20261211-home-apple-v3'));
  assert.ok(sw.includes("'./styles/lorefy-home-apple.css?v=20261211-home-apple-v3'"));
});
