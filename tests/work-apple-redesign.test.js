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
  // Sticky frosted sliding segmented capsule section nav (3-tab & 4-tab) + sliding reader tabs
  assert.match(css, /nav\.lf-work-section-nav\s*\{[\s\S]*?border-radius:\s*999px\s*!important/);
  assert.match(css, /nav\.lf-work-section-nav::before/);
  assert.match(css, /nav\.lf-work-section-nav:has\(> button:nth-child\(4\)\)::before/);
  assert.match(css, /\.lf-work-reader-tabs::before/);
  assert.match(css, /\.lf-chapter-more-menu > button\.lf-work-discuss-action svg/);
  // Blurred ambient hero aura + physical Apple Books spine groove
  assert.match(css, /blur\(38px\)/);
  assert.match(css, /\.lf-work-poster::after/);
  // Fixes ••• menu z-index collision over sticky section nav
  assert.match(css, /\.lf-work-identity:has\(\.lf-chapter-more-menu:not\(\[hidden\]\)\)/);
  // Fixes Character Studio 2-column grid-template-areas bug + symmetric Top-10 podium
  assert.match(css, /grid-template-areas:\s*"face"\s*"meta"\s*"score"\s*!important/);
  assert.match(css, /\.lf-ml-page \.lf-clx-rest/);
  // Apple subtractions & v6 additions: hidden bottom nav on detail, collapsing bar, info strip, cast rail, histogram, bulk read
  assert.match(css, /\[data-screen="detail"\]\s*>\s*\.lf-bottom-nav[\s\S]*?display:\s*none\s*!important/);
  assert.match(css, /\.lf-work-sticky-bar/);
  assert.match(css, /\.lf-work-info-strip/);
  assert.match(css, /\.lf-work-cast-rail/);
  assert.match(css, /\.lf-work-rating-summary/);
  assert.match(css, /\.lf-work-taste-badge/);
  assert.match(css, /\.lf-work-moods/);
  assert.match(css, /\.lf-work-quotes-card/);
  assert.match(css, /\.lf-work-reread-box/);
  assert.match(css, /\[data-review-filter="dislikes"\]/);
  assert.match(css, /\.lf-chapter-bulk-read/);
  assert.match(css, /\.lf-detail-scores > div > div:nth-child\(2\)/);
  assert.match(css, /\.lf-score-bar-fill/);
  assert.match(css, /\.lf-work-reviews-write-btn/);
  assert.match(css, /\.lf-work-log-heading:has\(\+ \.lf-work-log-checkpoint\)/);
  assert.match(css, /\.nc-sheet\.lf-rating-sheet\.lf-rv/);
  assert.match(css, /\.lf-rev-top4-chip/);
  assert.match(css, /\.lf-suggestion-rail > button/);
  assert.match(css, /\.lf-character-filter-chip\.is-active/);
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

test('work detail stylesheet is loaded before review-editor and precached in sw.js, with 1-tap community discuss and quick quote bridges', () => {
  const index = read('index.html');
  const sw = read('sw.js');
  const chapterJs = read('modules/lorefy-chapter-detail.js');
  const communityJs = read('modules/lorefy-community.js');
  const enhJs = read('modules/lorefy-work-enhancements.js');
  const css = read('styles/lorefy-work-apple.css');
  assert.ok(index.includes('styles/lorefy-work-apple.css?v=20261220-android-discord-01'));
  assert.ok(index.includes('modules/lorefy-work-enhancements.js?v=20261214-interface-01'));
  assert.ok(index.indexOf('styles/lorefy-work-apple.css') < index.indexOf('styles/lorefy-review-editor.css'));
  assert.ok(sw.includes("'./styles/lorefy-work-apple.css?v=20261220-android-discord-01'"));
  assert.ok(sw.includes("'./modules/lorefy-work-enhancements.js?v=20261214-interface-01'"));
  assert.match(enhJs, /enhanceStickyHeader/);
  assert.match(enhJs, /enhanceInfoStrip/);
  assert.match(enhJs, /enhanceCastRail/);
  assert.match(enhJs, /enhanceRatingSummary/);
  assert.match(enhJs, /enhanceBulkChapterRead/);
  assert.match(enhJs, /enhanceScoreBars/);
  assert.match(enhJs, /lf-work-reviews-write-btn/);
  assert.match(chapterJs, /lf-work-discuss-action/);
  assert.match(chapterJs, /lf-work-quick-quote-action/);
  assert.match(chapterJs, /lorefy:compose-work/);
  assert.match(chapterJs, /lorefy:quick-quote/);
  assert.match(communityJs, /addEventListener\('lorefy:compose-work'/);
  assert.match(communityJs, /addEventListener\('lorefy:compose-quote'/);
  assert.match(communityJs, /__lorefyCommunityPostsSnapshot/);
  assert.match(enhJs, /lf-work-reviews-toolbar/);
  assert.match(enhJs, /lf-work-pace-strip/);
  assert.match(enhJs, /lf-work-community-buzz/);
  assert.match(enhJs, /lf-quick-quote-sheet/);
  assert.match(css, /\[data-review-filter="safe"\]\s+\.lf-review-card\[data-review-spoiler="1"\]/);
  assert.match(css, /\.lf-quick-quote-sheet\s*\{/);
});

test('work enhancements compute reading pace and persist canonical quick quotes safely', () => {
  const vm = require('node:vm');
  const store = new Map();
  const events = [];
  const sandbox = {
    module: { exports: {} },
    window: null,
    document: { documentElement: { lang: 'ar' } },
    localStorage: {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, String(v))
    },
    CustomEvent: class { constructor(type, init) { this.type = type; this.detail = init && init.detail; } },
    dispatchEvent: (ev) => events.push(ev)
  };
  sandbox.window = sandbox;
  vm.runInNewContext(read('modules/lorefy-reading-diary-core.js'), sandbox);
  vm.runInNewContext(read('modules/lorefy-work-enhancements.js'), sandbox);
  const api = sandbox.module.exports;

  // Pace calculation for manga (5m/ch) and novels (12m/ch)
  const mangaPace = api.computeReadingPace(50, 100, false);
  assert.equal(mangaPace.pct, 50);
  assert.equal(mangaPace.remaining, 50);
  assert.equal(mangaPace.minutes, 250);
  assert.equal(mangaPace.completed, false);

  const novelDone = api.computeReadingPace(20, 20, true);
  assert.equal(novelDone.pct, 100);
  assert.equal(novelDone.completed, true);
  assert.equal(api.computeReadingPace(0, 0, false), null);

  // Quick quote persists in canonical readingDiary format
  const saved = api.saveQuickQuoteToDiary({ workId: 'hxh-1', isNovel: false, chapter: 400 }, 'الحياة رحلة وليست وجهة فقط', 401, false);
  assert.equal(saved.id, 'hxh-1');
  assert.equal(saved.type, 'quote');
  assert.equal(saved.anchorType, 'chapter');
  assert.equal(saved.anchorValue, 401);
  assert.equal(saved.spoiler, false);
  const diary = JSON.parse(store.get('lorefy.user.readingDiary.v1'));
  assert.equal(diary.length, 1);
  assert.equal(diary[0].quote, 'الحياة رحلة وليست وجهة فقط');
  assert.equal(events.length, 1);
  assert.equal(events[0].type, 'lorefy:diary-changed');
  // The reading diary rewrites its list through merge; a quote it does not recognise would be deleted.
  assert.equal(sandbox.LorefyReadingDiaryCore.merge(diary, []).filter((row) => row.type === 'quote').length, 1);
  assert.equal(api.saveQuickQuoteToDiary({ workId: 'hxh-1' }, 'بلا موضع', '', false), null);
  assert.equal(api.saveQuickQuoteToDiary({ workId: 'hxh-1' }, 'x'.repeat(281), 3, false), null);
  const setItem = sandbox.localStorage.setItem;
  sandbox.localStorage.setItem = () => { throw new Error('QuotaExceededError'); };
  assert.equal(api.saveQuickQuoteToDiary({ workId: 'hxh-1' }, 'الجهاز ممتلئ', 3, false), null);
  sandbox.localStorage.setItem = setItem;

  // Visual score fill bars append non-destructively with accurate 0..100% width
  const createdBars = [];
  const fakeTile = {
    childNodes: [{ textContent: 'القصة 4.5' }],
    querySelector: () => null,
    appendChild: (node) => { createdBars.push(node); }
  };
  sandbox.document.createElement = (tag) => {
    const attrs = {};
    const props = {};
    const children = [];
    return {
      tagName: tag.toUpperCase(),
      children,
      style: { setProperty: (k, v) => { props[k] = v; }, getPropertyValue: (k) => props[k] || '' },
      setAttribute: (k, v) => { attrs[k] = String(v); },
      getAttribute: (k) => attrs[k],
      appendChild: (c) => { children.push(c); return c; },
      querySelector: (sel) => (sel === '.lf-score-bar-fill' ? children[0] || null : null)
    };
  };
  api.enhanceScoreBars({ querySelectorAll: () => [fakeTile] });
  assert.equal(createdBars.length, 1);
  assert.equal(createdBars[0].getAttribute('data-score-pct'), '90%');
  assert.equal(createdBars[0].children[0].style.getPropertyValue('--score-pct'), '90%');

  // App Store rating histogram aggregates real scores accurately and falls back cleanly
  const histReal = api.computeRatingHistogram([5, 5, 4, 2], 0);
  assert.equal(histReal.count, 4);
  assert.equal(histReal.avg, 4);
  assert.deepEqual(Array.from(histReal.pcts), [50, 25, 0, 25, 0]);
  assert.equal(api.computeRatingHistogram([], 4.7), null, 'no reviews means no invented distribution');

  // Taste Match computes bounded percentage from user preferences + rating
  const highMatch = api.computeTasteMatch(
    { type: 'مانجا', genres: ['أكشن', 'خيال'] },
    { formats: ['مانجا'], genres: ['أكشن', 'خيال'] },
    4.8
  );
  assert.ok(highMatch >= 90 && highMatch <= 99);
  assert.equal(api.computeTasteMatch({}, {}, 0), null);
  assert.equal(api.computeTasteMatch({ type: 'مانجا' }, {}, 4.8), null, 'a public rating alone is not personal taste');

  sandbox.LorefyExploreStudio = require('../modules/lorefy-explore-studio');
  assert.equal(api.computeTasteMatch({ genres: ['Romance'] }, { genres: ['أكشن'] }, 0), null);
  assert.ok(api.computeTasteMatch({ genres: ['Action'] }, { genres: ['أكشن'] }, 0) > 0, 'Arabic picks match English catalog genres');

  // Mood tags toggle and cap cleanly at 3 selections per work
  api.toggleWorkMood('berserk-1', 'dark');
  api.toggleWorkMood('berserk-1', 'world');
  api.toggleWorkMood('berserk-1', 'emotional');
  api.toggleWorkMood('berserk-1', 'hype');
  assert.deepEqual(Array.from(api.readWorkMoods('berserk-1')), ['world', 'emotional', 'hype']);
  api.toggleWorkMood('berserk-1', 'world');
  assert.deepEqual(Array.from(api.readWorkMoods('berserk-1')), ['emotional', 'hype']);

  // Re-read counter & reading dates persist cleanly
  const rr = api.saveWorkReread('berserk-1', { rereads: 3, startedAt: '2026-01-10', finishedAt: '2026-03-20' });
  assert.equal(rr.rereads, 3);
  assert.equal(rr.startedAt, '2026-01-10');
  assert.equal(api.readWorkReread('berserk-1').finishedAt, '2026-03-20');

  // Apple Music-style Work Share Card delegates directly to LorefyShareComposer
  let openedPayload = null;
  sandbox.LorefyShareComposer = { open: (payload) => { openedPayload = payload; } };
  api.openWorkShareCard({ workId: 'hxh-1', title: 'Hunter x Hunter', author: 'Togashi', format: 'مانجا · 1998', rating: 4.8, image: 'cover.jpg' });
  assert.ok(openedPayload);
  assert.equal(openedPayload.kind, 'work');
  assert.equal(openedPayload.title, 'Hunter x Hunter');
  assert.match(openedPayload.text, /الحياة رحلة/);
  api.saveQuickQuoteToDiary({ workId: 'spoiled-1' }, 'البطل يموت', 9, true);
  api.openWorkShareCard({ workId: 'spoiled-1', title: 'Spoiled', rating: 4 });
  assert.doesNotMatch(String(openedPayload.text || ''), /البطل يموت/);
});

test('review composer exposes single Dislike=0 action and work identity displays per-work dislike count', () => {
  const vm = require('node:vm');
  const nodes = [];
  const scope = {
    module: { exports: {} },
    React: {
      Fragment: 'Fragment',
      createElement: (type, props, ...children) => {
        const n = { type, props: props || {}, children: children.flat(Infinity) };
        nodes.push(n);
        return n;
      },
      useState: (v) => [v, () => {}],
      useRef: (v) => ({ current: v }),
      useEffect() {}
    },
    NenIcons: { Feather: 'Feather', ThumbsDown: 'ThumbsDown' }
  };
  vm.runInNewContext(read('modules/lorefy-review-editor.js'), scope);
  const { workDislikeCount } = scope.module.exports;

  const sampleReviews = [
    { mid: 'w1', r: 0, recVal: 'no' },
    { mid: 'w1', r: 0, rec: false },
    { mid: 'w1', r: 4.5, recVal: 'yes' },
    { mid: 'w1', r: 2, recVal: 'no' },
    { mid: 'w2', r: 0, recVal: 'no' }
  ];
  assert.equal(workDislikeCount(sampleReviews, 'w1'), 2);
  assert.equal(workDislikeCount(sampleReviews, 'w2'), 1);
  assert.equal(workDislikeCount(sampleReviews, 'w3'), 0);

  // Composer has only ONE verdict button (Dislike = 0 / 5), no "أنصح به"
  nodes.length = 0;
  scope.LorefyReviewComposer({
    language: 'ar', work: { id: 'w1', title: 'Berserk' }, rating: 0, ratings: {}, fields: [],
    textRef: { current: '' }, momentRef: { current: '' }, images: [], icons: { ThumbsDown: 'ThumbsDown' },
    onRating() {}, onRecommend() {}, onMetric() {}
  });
  const verdict = nodes.find((n) => n.props && String(n.props.className || '').includes('lf-rv-verdict'));
  assert.ok(verdict);
  const verdictBtns = verdict.children.filter((c) => c && c.type === 'button');
  assert.equal(verdictBtns.length, 1);
  assert.ok(verdictBtns[0].props['data-review-dislike'] !== undefined);
  assert.ok(verdictBtns[0].children.includes('دس لايك'));

  // WorkIdentity renders per-work dislike badge with exact live count
  nodes.length = 0;
  scope.LorefyWorkIdentity({
    language: 'ar', work: { id: 'w1', title: 'Berserk', type: 'مانجا', yr: 1989 },
    rating: 4.7, reviews: sampleReviews, cover: '', fallback: ''
  });
  const badge = nodes.find((n) => n.props && String(n.props.className || '').includes('lf-work-dislike-badge'));
  assert.ok(badge);
  assert.equal(badge.props['data-dislike-count'], '2');
});
