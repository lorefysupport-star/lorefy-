const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const share = require('../modules/lorefy-share-composer.js');

test('saved share templates resolve to the closest new style', () => {
  const aliases = {
    poster: 'artwork', spotlight: 'artwork', cinema: 'artwork', polaroid: 'artwork',
    editorial: 'light', ticket: 'light', shelf: 'light', ink: 'light', journal: 'light',
    grid: 'dark', night: 'dark', moon: 'dark', nebula: 'dark', gallery: 'dark', pixel: 'dark', orbit: 'dark'
  };
  for (const [former, current] of Object.entries(aliases)) {
    const chosen = share.settings({ template: former, format: 'square', theme: 'custom', accent: '#992233' });
    assert.equal(chosen.template, current, former);
    assert.equal(chosen.format, 'square');
    assert.equal(chosen.accent, '#992233');
  }
});

test('share image labels use the content type rather than the layout or title', () => {
  const cases = [
    [{ kind: 'work' }, 'سجل القراءة', 'Reading log'],
    [{ kind: 'review' }, 'مراجعة', 'Review'],
    [{ kind: 'list' }, 'قائمة أعمال', 'Reading list'],
    [{ kind: 'top', title: 'شخصيات' }, 'أفضل الأعمال', 'Top works'],
    [{ kind: 'top', subject: 'characters' }, 'أفضل الشخصيات', 'Top characters'],
    [{ kind: 'ranking' }, 'ترتيب الشخصيات', 'Character ranking'],
    [{ kind: 'top', subject: 'authors' }, 'أفضل المؤلفين', 'Top authors'],
    [{ kind: 'quote' }, 'اقتباس', 'Quote'],
    [{ kind: 'post' }, 'منشور', 'Post'],
    [{ kind: 'recap' }, 'ملخص السنة', 'Year in reading'],
    [{ kind: 'recap', subject: 'month' }, 'ملخص الشهر', 'Month in reading']
  ];
  for (const [input, ar, en] of cases) {
    const model = share.normalize(input);
    assert.equal(share.kindLabel(model, false), ar);
    assert.equal(share.kindLabel(model, true), en);
  }
  assert.equal(share.kindLabel(share.normalize({ label: 'A custom label' }), true), 'A custom label');
});

test('blank cover sources can render while failures for supplied sources stay retryable', async () => {
  const model = share.normalize({ kind: 'list', items: [{ name: 'Without a cover' }, { name: 'With a cover', image: 'cover.webp' }] });
  const chosen = share.settings({ template: 'editorial' });
  const image = { naturalWidth: 360, naturalHeight: 540 };
  const loaded = await share.loadPage(model, chosen, 0, async src => src ? image : null);
  assert.deepEqual(loaded.images, [null, image]);
  await assert.rejects(share.loadPage(model, chosen, 0, async () => null), { code: 'LOREFY_SHARE_MEDIA_UNAVAILABLE' });
});

test('Arabic export text uses the numeric face for both standalone and mixed-script digits', () => {
  const model = share.normalize({kind: 'review', title: 'طبعة ٢٠٢٦', rating: 4.5});
  const chosen = share.settings({template: 'artwork', font: 'kufi'});
  const calls = [];
  const ctx = new Proxy({
    measureText: value => ({width: value.length * 14}),
    fillText(value) { calls.push([value, this.font]); }
  }, {get: (target, key) => key in target ? target[key] : () => {}});
  const loaded = {plan: share.plan(model, chosen, 0), images: []};
  share.draw(ctx, model, chosen, loaded, share.palette(chosen), 'ar');
  for (const expected of ['طبعة ٢٠٢٦', '٤٫٥']) {
    assert.match(calls.find(([value]) => value.includes(expected))[1], /"Lorefy Digits", "Lorefy Kufi"/);
  }
  share.draw(ctx, model, chosen, loaded, share.palette(chosen), 'en');
  assert.match(calls.find(([value]) => value === '4.5 / 5')[1], /px "Lorefy Kufi"/);
});

const top = n => share.normalize({kind:'top', items:Array.from({length:n}, (_, i) => ({name:'Work '+i}))});

test('light rows keep rank, cover and title on one line and split into two columns only when short of room', () => {
  const story = share.plan(top(10), share.settings({template:'light', format:'story'}), 0).items;
  assert.equal(new Set(story.map(row => row.cell.x)).size, 1);
  for (const format of ['portrait', 'square']) {
    const rows = share.plan(top(10), share.settings({template:'light', format}), 0).items;
    assert.ok(rows[5].cell.x > rows[0].cell.x, format);
    assert.equal(rows[5].cell.y, rows[0].cell.y, 'the second column starts at the top');
    for (const row of rows) {
      assert.ok(row.rank.x + row.rank.w <= row.image.x);
      assert.ok(row.image.x + row.image.w <= row.caption.x);
      assert.ok(row.caption.w >= 200, JSON.stringify(row.caption));
    }
  }
});

test('dark grid gives every cover the same 2:3 frame and centres a short last row', () => {
  for (const format of ['story', 'portrait', 'square']) {
    const {items} = share.plan(top(10), share.settings({template:'dark', format}), 0);
    assert.equal(new Set(items.map(row => row.image.w)).size, 1);
    assert.ok(items.every(row => Math.abs(row.image.h / row.image.w - 1.5) < .02));
    const last = items.filter(row => row.image.y === items[9].image.y);
    const left = last[0].image.x - 72, right = 1008 - last.at(-1).image.x - last.at(-1).image.w;
    assert.ok(Math.abs(left - right) < 1, format);
  }
});

test('a short review sits centred under its cover in the tall formats', () => {
  for (const format of ['story', 'portrait']) {
    const model = share.normalize({kind:'review', title:'Monster', rating:4, items:[{image:'cover.webp'}]});
    const plan = share.plan(model, share.settings({template:'artwork', format}), 0);
    assert.equal(plan.centered, true);
    assert.equal(plan.image.x + plan.image.w / 2, 540);
    assert.ok(plan.image.y + plan.image.h < plan.caption.y);
  }
});

test('recaps keep every stat and fit the stats, chart and covers inside the frame', () => {
  for (const subject of ['year','month']) for (const format of ['story','portrait','square']) for (const {id} of share.templates) {
    const stats = Array.from({length:subject==='year'?4:3}, (_, i) => ({value:100-i,label:'Metric '+i}));
    const model = share.normalize({kind:'recap',subject,stats,activity:[8,0,4,null],items:subject==='year'?Array.from({length:5},()=>({name:'Cover'})):[]});
    const {recap,items,footerY} = share.plan(model,share.settings({template:id,format}),0);
    assert.equal(recap.stats.length,stats.length);
    for (const r of [recap.title,...recap.stats,recap.chart,...items.map(row => row.image)]) assert.ok(r.w>0&&r.h>0&&r.x>=72&&r.x+r.w<=1008.1&&r.y+r.h<=footerY,JSON.stringify({subject,format,id,r}));
    assert.ok(recap.chart.h >= 200);
  }
});

test('author list options hand the ordered authors to the editable image studio', () => {
  const source = fs.readFileSync('modules/lorefy-profile-sections.js', 'utf8');
  let opened, focused = false;
  const scope = {
    root: { LorefyShareComposer: { open: model => { opened = model; }, currentProfile: () => ({ handle: 'reader' }) } },
    doc: { documentElement: { lang: 'en' } },
    current: () => true, text: () => ({}), icon() {},
    node: (tag, attrs, children) => ({ tag, children, addEventListener() {}, focus() { focused = true; } }),
    button: (label, icon, click) => ({ label, click })
  };
  vm.runInNewContext(source.slice(source.indexOf('  function folderOptions('), source.indexOf('  function showFolder(')), scope);
  const items = [{ name: 'Ursula K. Le Guin' }, { name: 'Octavia E. Butler' }];
  const options = scope.folderOptions({}, { kind: 'authors', name: 'Favorite authors', items });
  options.children[1].children.find(action => action.label === 'Share image').click();
  assert.equal(opened.subject, 'authors');
  assert.equal(opened.items, items);
  assert.equal(opened.profile.handle, 'reader');
  assert.equal(focused, true);
});

test('a long single word shrinks to fit before it is split mid-word', () => {
  const word = 'Supercalifragilisticexpialidocious';
  const model = share.normalize({kind:'top', items:[{name:word, image:'cover.webp'}]});
  const chosen = share.settings({template:'dark', format:'square'});
  const calls = [];
  const base = {measureText(value) { return {width:value.length*Number(/(\d+)px/.exec(this.font)[1])*.55}; }, fillText(value) { calls.push(value); }};
  const ctx = new Proxy(base, {get: (t, k) => k in t ? t[k] : () => ({data: new Uint8ClampedArray(4)})});
  const image = {naturalWidth:360, naturalHeight:540, width:360, height:540};
  const plan = share.plan(model, chosen, 0);
  assert.ok(word.length * 26 * .55 > plan.items[0].caption.w, 'the name needs shrinking at full size');
  share.draw(ctx, model, chosen, {plan, images:[image]}, share.palette(chosen), 'en');
  assert.ok(calls.includes(word), calls.join(' | '));
});
