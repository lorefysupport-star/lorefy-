'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

test('screens Apple Obsidian redesign owns lorefy-screens layer and covers every core screen', () => {
  const css = read('styles/lorefy-screens-apple.css');
  assert.match(css, /@layer lorefy-screens\s*\{/);
  for (const selector of [
    '.lf-profile-reading-metrics',
    '.lf-profile-section-tabs',
    '.lf-detail-page',
    '.lf-rating-sheet',
    '.lf-explore-cinema .lf-explore-feature',
    '.lf-explore-cinema .lf-explore-work',
    '.lf-library-cinema .lf-library-grid:not(.is-spine-view):not(.is-showcase-view) .lf-library-card',
    '.lf-library-cinema .lf-library-tabs button',
    '.lf-notifications-page .lf-inbox-group',
    '.lf-settings-sheet'
  ]) {
    assert.ok(css.includes(selector), 'Missing selector: ' + selector);
  }
  assert.doesNotMatch(css, /#6cf2d8/i);
  assert.match(css, /\[data-screen="discover"\],\s*\[data-screen="library"\]/);
  assert.match(css, /@media\s*\(prefers-reduced-transparency:\s*reduce\)/);
  assert.match(css, /@media\s*\(prefers-reduced-motion:\s*reduce\)/);
});

test('screens Apple Obsidian redesign leaves profile banner, avatar, and 3D spine geometry untouched', () => {
  const css = read('styles/lorefy-screens-apple.css');
  assert.doesNotMatch(css, /\.lf-profile-banner\s*\{|\.lf-reader-banner\s*\{|\.lf-profile-avatar\s*\{|\.lf-reader-avatar\s*\{/);
  assert.doesNotMatch(css, /mask-image|object-position|is-spine-view\s+\.lf-library-card/);
});

test('screens Apple Obsidian stylesheet is loaded by index.html and precached in sw.js', () => {
  const index = read('index.html');
  const sw = read('sw.js');
  const asset = 'styles/lorefy-screens-apple.css?v=20261211-screens-apple-v2';
  assert.ok(index.includes(asset));
  assert.ok(sw.includes("'./" + asset + "'"));
});
