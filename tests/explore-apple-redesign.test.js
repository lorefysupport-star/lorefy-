const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const studio = require('../modules/lorefy-explore-studio');
const enh = require('../modules/lorefy-explore-enhancements');

test('Explore matchesFilters supports rating threshold and short-read filtering', () => {
  const shortHigh = { id: 'a', type: 'Manga', ch: 28, r: 4.6, rSrc: 'MAL', st: 'completed', genres: ['Action'] };
  const longHigh = { id: 'b', type: 'Manga', ch: 400, r: 4.8, rSrc: 'MAL', st: 'ongoing', genres: ['Action'] };
  const shortUnrated = { id: 'c', type: 'Novel', pages: 180, r: 4.9, st: 'completed', genres: ['Drama'] };

  assert.equal(studio.matchesFilters(shortHigh, { genres: [], status: 'all', rating: 4.5, short: true }), true);
  assert.equal(studio.matchesFilters(longHigh, { genres: [], status: 'all', rating: 4.5, short: true }), false);
  assert.equal(studio.matchesFilters(shortUnrated, { genres: [], status: 'all', rating: 4, short: true }), false);
  assert.equal(studio.matchesFilters(shortUnrated, { genres: [], status: 'all', rating: 0, short: true }), true);
});

test('Explore genre chips add and remove genres, and each chosen genre narrows the list', () => {
  const both = { id: 'a', genres: ['Action', 'Romance'], st: 'completed' };
  const action = { id: 'b', genres: ['Action'], st: 'completed' };
  assert.equal(studio.matchesFilters(both, { genres: ['Action', 'Romance'], status: 'all', rating: 0 }), true);
  assert.equal(studio.matchesFilters(action, { genres: ['Action', 'Romance'], status: 'all', rating: 0 }), false);
  const picks = [];
  const React = { createElement: (type, props, ...children) => ({ type, props, children: children.flat() }) };
  global.React = React;
  const strip = enh.FormatGenreStrip({ genres: ['Action', 'Romance'], activeGenres: ['Action'], onSelect: next => picks.push(next) });
  delete global.React;
  const chip = label => strip.children.find(child => child.children.includes(label));
  chip('Romance').props.onClick();
  chip('Action').props.onClick();
  assert.deepEqual(picks, [['Action', 'Romance'], []]);
});

test('Explore enhancements derive community trending with dislike counts and real ratings', () => {
  const works = {
    w1: { id: 'w1', title: 'Berserk', type: 'Manga', r: 4.9, rSrc: 'MAL', genres: ['Dark Fantasy'] },
    w2: { id: 'w2', title: 'Dune', type: 'Novel', r: 4.4, rSrc: 'OL', genres: ['Sci-Fi'] }
  };
  const reviews = [
    { mid: 'w1', r: 5, ts: 100 },
    { mid: 'w1', r: 4, ts: 200 },
    { mid: 'w1', r: 0, recVal: 'no', ts: 300 },
    { mid: 'w2', r: 4.5, ts: 250 }
  ];
  const trending = enh.deriveCommunityTrending(reviews, id => works[id]);
  assert.equal(trending.length, 2);
  assert.equal(trending[0].work.id, 'w1');
  assert.equal(trending[0].count, 3);
  assert.equal(trending[0].dislikes, 1);
  assert.equal(trending[0].avg, 4.5);
  assert.equal(trending[1].work.id, 'w2');
});

test('Explore enhancements compute taste match and short-work helper accurately', () => {
  assert.equal(enh.isShortWork({ pages: 210 }), true);
  assert.equal(enh.isShortWork({ ch: 35 }), true);
  assert.equal(enh.isShortWork({ ch: 120, pages: 900 }), false);
  assert.equal(enh.realRating({ r: 4.5, rSrc: 'Verified' }), 4.5);
  assert.equal(enh.realRating({ r: 5 }), 0);

  const score = enh.computeTasteMatch(
    { id: 'x', genres: ['Fantasy', 'Mystery'], r: 4.6, rSrc: 'MAL' },
    { genres: ['Fantasy', 'Mystery'] },
    {},
    () => null
  );
  assert.ok(score >= 80 && score <= 98);

  // Also verify delegation when LorefyWorkEnhancements is loaded in globalThis
  const workEnh = require('../modules/lorefy-work-enhancements');
  assert.equal(globalThis.LorefyWorkEnhancements, workEnh);
  const delegatedScore = enh.computeTasteMatch(
    { id: 'x', type: 'Manga', genres: ['Fantasy', 'Mystery'], r: 4.6, rSrc: 'MAL' },
    { formats: ['Manga'], genres: ['Fantasy', 'Mystery'] },
    {},
    () => null
  );
  assert.ok(delegatedScore >= 80 && delegatedScore <= 99, 'delegated computeTasteMatch must return numeric percentage, got ' + delegatedScore);
});

test('Explore Apple v2 CSS enforces 90/8/2 monochrome surfaces, auto-hides empty friend shelf, and registers in index.html & sw.js', () => {
  const css = fs.readFileSync('styles/lorefy-explore-apple-v2.css', 'utf8');
  const html = fs.readFileSync('index.html', 'utf8');
  const sw = fs.readFileSync('sw.js', 'utf8');

  assert.doesNotMatch(css, /#6cf2d8/i, 'must not contain legacy neon mint');
  assert.doesNotMatch(css, /#8b7cf6/i, 'must not contain legacy loud purple');
  assert.doesNotMatch(css, /#1c1c1e|#2c2c2e/i, 'must use live Lorefy theme tokens (--ui-surface/--ui-fill) for Light, Dark & Soft themes');
  assert.match(css, /--exp-surface:\s*var\(--ui-surface\)/);
  assert.match(css, /--exp-surface-2:\s*var\(--ui-fill\)/);
  assert.match(css, /--exp-accent:\s*var\(--ui-action-fill,\s*var\(--ui-action\)\)/);
  assert.match(css, /\.lf-friend-activity:not\(:has\(\.lf-friend-rail\)\)\s*\{\s*display:\s*none\s*!important/);
  assert.match(css, /\.lf-explore-dialog[\s\S]*safe-area-inset-bottom/);
  assert.match(css, /\.lf-exp-quick-rail/);
  assert.match(css, /\.lf-exp-surprise-card/);
  assert.match(css, /^[\s\S]*@layer lorefy-screens\s*\{/);
  assert.match(css, /@keyframes lf-exp-progress-fill/);
  assert.match(css, /prefers-reduced-motion:\s*reduce/);
  assert.match(css, /\.lf-exp-collection-tile/);
  assert.match(css, /\.lf-exp-genre-chip/);
  assert.match(css, /grid-template-rows:\s*auto\s*!important/);
  assert.match(css, /grid-column:\s*2\s*!important/);
  assert.match(html, /styles\/lorefy-explore-apple-v2\.css\?v=20261213-feather-01/);
  assert.match(html, /modules\/lorefy-explore-enhancements\.js\?v=20261220-android-discord-01/);
  assert.match(sw, /styles\/lorefy-explore-apple-v2\.css\?v=20261213-feather-01/);
  assert.match(sw, /modules\/lorefy-explore-enhancements\.js\?v=20261220-android-discord-01/);
});

test('Explore hero auto-advance, Types browse upgrades, and API media server cover hosts are wired', () => {
  assert.equal(typeof enh.HeroAutoAdvance, 'function');
  assert.equal(typeof enh.BrowseCollections, 'function');
  assert.equal(typeof enh.BrowseGenres, 'function');
  assert.equal(typeof enh.FormatGenreStrip, 'function');
  assert.equal(enh.HERO_AUTOPLAY_MS, 5500);
  const server = fs.readFileSync('tools/lorefy-api-server.js', 'utf8');
  assert.match(server, /"royalroadcdn\.com"/);
  assert.match(server, /"\.webp":\s*"image\/webp"/);
  assert.match(server, /replace\(\/\^www\\\.\//);
});
