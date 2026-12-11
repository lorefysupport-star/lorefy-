'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

test('community Apple redesign stylesheet owns lorefy-screens layer and respects accessibility media queries', () => {
  const css = read('styles/lorefy-community-apple.css');
  assert.match(css, /@layer lorefy-screens\s*\{/);
  assert.match(css, /article\.lf-community-post-card,\s*article\.lf-community-review-post/);
  assert.match(css, /border-radius:\s*24px\s*!important/);
  assert.match(css, /@media\s*\(prefers-reduced-transparency:\s*reduce\)/);
  assert.match(css, /@media\s*\(prefers-reduced-motion:\s*reduce\)/);
  // Composer uses semantic tokens rather than hardcoded dark/mint colors
  assert.doesNotMatch(css, /#6cf2d8/i);
  assert.match(css, /\.lf-community-compose-submit\s*\{[^}]*var\(--ui-action-fill,\s*var\(--ui-action\)\)/s);
});

test('community spoiler gate masks text inside frosted spoiler wrap and reveals cleanly', () => {
  const js = read('modules/lorefy-community.js');
  assert.match(js, /lf-post-spoiler-wrap is-masked/);
  assert.match(js, /lf-post-spoiler-pill/);
  assert.match(js, /spoilerWrap\.classList\.remove\('is-masked'\)/);
  assert.match(js, /body\.removeAttribute\('aria-hidden'\)/);
});

test('community empty state uses editorial feather emblem asset and is precached', () => {
  const js = read('modules/lorefy-community.js');
  const index = read('index.html');
  const sw = read('sw.js');
  assert.ok(fs.existsSync(path.join(root, 'assets/home/community-feather-empty.jpg')));
  assert.match(js, /assets\/home\/community-feather-empty\.jpg/);
  assert.match(js, /lf-community-empty-cta/);
  assert.ok(index.includes('styles/lorefy-community-apple.css?v=20261211-community-apple-v10'));
  assert.ok(sw.includes("'./styles/lorefy-community-apple.css?v=20261211-community-apple-v10'"));
  assert.ok(sw.includes("'./assets/home/community-feather-empty.jpg'"));
});

test('post thread and review detail use unified grouped replies, curved connectors, single-pill reply bar, and safe-area clearance', () => {
  const css = read('styles/lorefy-community-apple.css');
  const js = read('modules/lorefy-community.js');
  // Theme-aware interactive tint for hashtags and mentions
  assert.match(css, /--lf-community-tint:\s*#409cff/);
  assert.match(css, /:is\(\.lf-post-tag,\s*\.lf-post-mention\)/);
  // Review detail hides bottom dock so reply bar never collides with it
  assert.match(css, /:has\(\.lf-review-detail\)\s*>\s*\.lf-bottom-nav[\s\S]*?display:\s*none\s*!important/);
  // Review detail overflow button aligns inside header inline-end slot
  assert.match(css, /\.lf-review-detail\s*>\s*\.lf-product-review-menu[\s\S]*?inset-inline-end:\s*16px\s*!important/);
  // Review detail reply input is borderless inside single rounded wrapper pill
  assert.match(css, /\.lf-review-detail\s+#rev-reply-input[\s\S]*?border:\s*0\s*!important/);
  // Unified Apple grouped thread replies with curved elbow connectors & home-indicator clearance
  assert.match(css, /\.lf-community-thread-reply\.has-children::after/);
  assert.match(css, /\.lf-community-thread-reply\.is-child::before[\s\S]*?border-end-start-radius:\s*12px\s*!important/);
  assert.match(css, /\.lf-community-thread-compose[\s\S]*?var\(--nc-bottom/);
  assert.match(js, /has-children/);
  assert.match(js, /is-last-child/);
  assert.match(js, /lf-post-replies-count/);
});

test('community supports content filter chips, work tagging, spoiler context shield, and interactive reader polls', () => {
  const css = read('styles/lorefy-community-apple.css');
  const js = read('modules/lorefy-community.js');
  // Content filter chips + CSS-only filtering preserving React review ownership
  assert.match(js, /lf-community-content-filters/);
  assert.match(js, /dataset\.contentFilter/);
  assert.match(css, /\.lf-community-page\[data-content-filter="review"\]/);
  assert.match(css, /\.lf-community-page\[data-content-filter="poll"\]/);
  // Work tagging + searchable picker + nested work frame
  assert.match(js, /function openWorkTagPicker\(/);
  assert.match(js, /function workTagAttachment\(/);
  assert.match(css, /\.lf-community-work-tag\s*\{/);
  // Smart spoiler context + progress-based auto shield
  assert.match(js, /function readerProgressChapter\(/);
  assert.match(js, /lf-post-spoiler-context/);
  assert.match(js, /lf-community-spoiler-context-input/);
  // Interactive polls in feed + composer poll builder
  assert.match(js, /function pollAttachment\(/);
  assert.match(js, /function renderPollPreview\(/);
  assert.match(js, /lf-community-poll-builder/);
  assert.match(css, /\.lf-community-poll-fill\s*\{/);
  // Quote Post (repost), Reading Progress Badge & Skeleton Shimmer
  assert.match(js, /function repostAttachment\(/);
  assert.match(js, /function renderRepostPreview\(/);
  assert.match(js, /lf-community-quote-trigger/);
  assert.match(js, /function formatReadingBadge\(/);
  assert.match(js, /lf-post-reading-badge/);
  assert.match(js, /function skeletonFeedCards\(/);
  assert.match(css, /\.lf-community-repost-card\s*\{/);
  assert.match(css, /\.lf-post-reading-badge\.is-done\s*\{/);
  assert.match(css, /\.lf-community-skeleton-card\s*\{/);
  // Connected Post Threads (Multi-part threads in composer & cards)
  assert.match(js, /function threadPartsOf\(/);
  assert.match(js, /lf-compose-thread-add/);
  assert.match(js, /lf-post-thread-parts/);
  assert.match(css, /\.lf-post-thread-preview\s*\{/);
  assert.match(css, /\.lf-post-thread-parts\s*\{/);
  // Bottom-anchored Editorial Thread Studio composer (Design 2) & non-overlapping reply avatar gutter
  assert.match(css, /@keyframes lf-sheet-rise/);
  assert.match(css, /@keyframes lf-spine-grow/);
  assert.match(css, /\.lf-community-compose-sheet\.lf-community-compose-glass[\s\S]*?align-items:\s*flex-end\s*!important/);
  assert.match(css, /\.lf-community-compose-tools button span[\s\S]*?clip-path:\s*none\s*!important/);
  assert.match(css, /\.lf-compose-ring\s*\{[\s\S]*?conic-gradient/);
  assert.match(js, /lf-composer-thread-spine/);
  assert.match(js, /lf-compose-thread-ghost-node/);
  assert.match(js, /lf-compose-ring/);
  // Dinggao Apple UI Motion & Craft Specs (003, 004, 014, 016, 017, 018, 020)
  assert.match(css, /--lf-dinggao-spring:\s*cubic-bezier\(0\.22,\s*1\.12,\s*0\.36,\s*1\)/);
  assert.match(css, /:is\(\.lf-home-feed-tabs,\s*\.lf-community-tabs\)::before/);
  assert.match(css, /@keyframes lf-feed-card-in/);
  assert.match(css, /@keyframes lf-modal-depth-in/);
  assert.match(css, /@keyframes lf-action-morph-pop/);
  assert.match(js, /function pulseActionMorph\(/);
  // 10 Reader-Native Composer Upgrades
  assert.match(js, /lf-composer-reading-chip/);
  assert.match(js, /lf-inline-spoiler/);
  assert.match(js, /lf-composer-flair-btn/);
  assert.match(js, /lf-composer-quick-rating/);
  assert.match(js, /lf-composer-audience-popover/);
  assert.match(js, /lf-composer-drafts-tray/);
  assert.match(js, /lf-composer-tag-chip/);
  assert.match(js, /lf-compose-thread-part-count/);
  assert.match(js, /lf-composer-preview-toggle/);
  assert.match(js, /finishSheetDrag/);
  assert.match(css, /\.lf-inline-spoiler\.is-revealed/);
  assert.match(css, /\.lf-composer-preview-card/);
  assert.match(css, /\.lf-community-thread-reply\.is-root\s+:is\(\.lf-community-post-body/);
});
