const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const editor = require('../modules/lorefy-review-editor.js');

function render(props) {
  const nodes = [];
  const window = { React: { createElement: (type, p, ...children) => { const n = { type, props: p || {}, children: children.flat(Infinity) }; nodes.push(n); return n; },
    useState: v => [v, () => {}], useRef: v => ({ current: v }), useEffect() {} } };
  vm.runInNewContext(fs.readFileSync('modules/lorefy-review-editor.js', 'utf8'), { window });
  window.LorefyReviewComposer(Object.assign({ language: 'en', work: { id: 'w', title: 'Work' }, rating: 0, ratings: {}, fields: [{ k: 'story', l: 'Story' }],
    textRef: { current: '' }, momentRef: { current: '' }, images: [], icons: {}, onRating() {}, onRecommend() {}, onMetric() {} }, props));
  return nodes;
}

test('every score band has a word in both languages, and a dislike reads as one', () => {
  assert.equal(editor.ratingWord(0, 'en'), 'Tap or drag the feathers');
  assert.equal(editor.ratingWord(0.25, 'en'), 'Disappointing');
  assert.equal(editor.ratingWord(1, 'en'), 'Disappointing');
  assert.equal(editor.ratingWord(1.25, 'en'), 'Fair');
  assert.equal(editor.ratingWord(3, 'en'), 'Good');
  assert.equal(editor.ratingWord(4, 'en'), 'Great');
  assert.equal(editor.ratingWord(4.75, 'en'), 'Amazing');
  assert.equal(editor.ratingWord(5, 'en'), 'Masterpiece');
  assert.equal(editor.ratingWord(5, 'ar'), 'تحفة');
  assert.equal(editor.ratingWord(0, 'ar', true), 'لم يعجبني');
});

test('a touch on the feathers maps to a quarter step from the reading start', () => {
  assert.equal(editor.pointerRating(0, 0, 200, false), 0.25, 'touching the edge still rates');
  assert.equal(editor.pointerRating(200, 0, 200, false), 5);
  assert.equal(editor.pointerRating(81, 0, 200, false), 2.25);
  assert.equal(editor.pointerRating(80, 0, 200, false), 2);
  assert.equal(editor.pointerRating(200, 0, 200, true), 0.25, 'in Arabic the row fills from the right');
  assert.equal(editor.pointerRating(0, 0, 200, true), 5);
  assert.equal(editor.pointerRating(-40, 0, 200, false), 0.25);
  assert.equal(editor.pointerRating(260, 0, 200, false), 5);
});

test('dragging the feathers picks ratings and publishing explains what is missing', () => {
  const picked = [];
  const nodes = render({ onRating: v => picked.push(v) });
  const scale = nodes.find(n => n.props.className === 'lf-rv-scale is-large');
  const target = { getBoundingClientRect: () => ({ left: 0, width: 200 }), setPointerCapture() {} };
  const at = (id, x, y, type) => ({ pointerId: id, pointerType: type, clientX: x, clientY: y, currentTarget: target });
  scale.props.onPointerDown(at(1, 100, 10, 'mouse'));
  scale.props.onPointerMove(at(1, 180, 10, 'mouse'));
  scale.props.onPointerUp(at(1, 180, 10, 'mouse'));
  scale.props.onPointerMove(at(1, 20, 10, 'mouse'));
  assert.deepEqual(picked, [2.5, 4.5, 4.5], 'moves after release do nothing');
  picked.length = 0;
  scale.props.onPointerDown(at(2, 100, 10, 'touch'));
  scale.props.onPointerMove(at(2, 103, 60, 'touch'));
  scale.props.onPointerCancel(at(2, 103, 60, 'touch'));
  assert.deepEqual(picked, [], 'a finger scrolling the sheet over the feathers does not rate');
  scale.props.onPointerDown(at(3, 60, 10, 'touch'));
  scale.props.onPointerUp(at(3, 60, 10, 'touch'));
  scale.props.onPointerDown(at(4, 60, 10, 'touch'));
  scale.props.onPointerMove(at(4, 140, 12, 'touch'));
  assert.deepEqual(picked, [1.5, 3.5], 'a tap rates, and so does a sideways drag');
  const footer = nodes.find(n => n.props.className === 'lf-rating-footer');
  assert.ok(footer.children.some(n => n && n.props && n.props.id === 'lf-rv-hint'));
  assert.equal(footer.children.find(n => n && n.type === 'button').props.disabled, true);
  const rated = render({ rating: 4 }).find(n => n.props.className === 'lf-rating-footer');
  assert.ok(!rated.children.some(n => n && n.props && n.props.id === 'lf-rv-hint'));
});

test('the composer stylesheet loads last so it owns its parts', () => {
  const index = fs.readFileSync('index.html', 'utf8');
  assert.ok(index.indexOf('styles/lorefy-review-editor.css') > index.indexOf('styles/lorefy-soft-themes.css'));
  const css = fs.readFileSync('styles/lorefy-review-editor.css', 'utf8');
  assert.match(css, /\.lf-rv-scale\[dir='rtl'\] \.lf-rv-fill \{ clip-path: inset\(0 0 0 calc\(100% - var\(--rv-fill, 0%\)\)\); \}/);
  assert.match(css, /prefers-reduced-motion: reduce/);
});
