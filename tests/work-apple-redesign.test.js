'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

test('work detail Apple redesign owns lorefy-screens layer, restores primary CTA, fixes review card padding, and removes legacy mint', () => {
  const css = read('styles/lorefy-work-apple.css');
  assert.match(css, /@layer lorefy-screens\s*\{/);
  // Never uses legacy mint #6cf2d8
  assert.doesNotMatch(css, /#6cf2d8/i);
  // Restores primary quick-add CTA hierarchy
  assert.match(css, /\.lf-chapter-quick-actions\s*>\s*\.lf-chapter-quick-add\s*\{[\s\S]*?linear-gradient/);
  // Sticky frosted segmented capsule section nav
  assert.match(css, /nav\.lf-work-section-nav\s*\{[\s\S]*?border-radius:\s*999px\s*!important/);
  // Fixes edge-hugging review card padding inside detail page
  assert.match(css, /\.lf-detail-page\s+\.lf-review-card\s*\{[\s\S]*?padding:\s*16px\s*!important[\s\S]*?border-radius:\s*24px\s*!important/);
  // Dinggao Spec 017 stagger + Spec 018 menu depth + bottom-anchored 30px sheets
  assert.match(css, /@keyframes lf-work-card-in/);
  assert.match(css, /@keyframes lf-work-menu-in/);
  assert.match(css, /border-radius:\s*30px 30px 0 0\s*!important/);
  // Character studio portal coverage + accessibility queries
  assert.match(css, /\.lf-character-page\.lf-character-studio/);
  assert.match(css, /@media\s*\(prefers-reduced-transparency:\s*reduce\)/);
  assert.match(css, /@media\s*\(prefers-reduced-motion:\s*reduce\)/);
});

test('work detail stylesheet is loaded before review-editor and precached in sw.js, with 1-tap community discuss bridge', () => {
  const index = read('index.html');
  const sw = read('sw.js');
  const chapterJs = read('modules/lorefy-chapter-detail.js');
  const communityJs = read('modules/lorefy-community.js');
  assert.ok(index.includes('styles/lorefy-work-apple.css?v=20261211-work-apple-v1'));
  assert.ok(index.indexOf('styles/lorefy-work-apple.css') < index.indexOf('styles/lorefy-review-editor.css'));
  assert.ok(sw.includes("'./styles/lorefy-work-apple.css?v=20261211-work-apple-v1'"));
  assert.match(chapterJs, /lf-work-discuss-action/);
  assert.match(chapterJs, /lorefy:compose-work/);
  assert.match(communityJs, /addEventListener\('lorefy:compose-work'/);
});
