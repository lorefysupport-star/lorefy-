const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const share = require('../modules/lorefy-share-composer.js');

test('saved share templates resolve to the closest print layout', () => {
  const aliases = {
    spotlight: 'poster', moon: 'night', ink: 'editorial', nebula: 'night',
    gallery: 'grid', journal: 'editorial', cinema: 'poster', ticket: 'ticket',
    polaroid: 'poster', pixel: 'grid', orbit: 'grid', shelf: 'shelf'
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
  const chosen = share.settings({template: 'poster', font: 'kufi'});
  const calls = [];
  const ctx = {
    fillRect() {},
    measureText: value => ({width: value.length * 14}),
    fillText(value) { calls.push([value, this.font]); }
  };
  const loaded = {plan: share.plan(model, chosen, 0), images: []};
  share.draw(ctx, model, chosen, loaded, share.palette(chosen), 'ar');
  for (const expected of ['طبعة ٢٠٢٦', '٤٫٥']) {
    assert.match(calls.find(([value]) => value.includes(expected))[1], /"Lorefy Digits", "Lorefy Kufi"/);
  }
  share.draw(ctx, model, chosen, loaded, share.palette(chosen), 'en');
  assert.match(calls.find(([value]) => value === '4.5 / 5')[1], /px "Lorefy Kufi"/);
});

test('editorial story uses newspaper columns with display-sized ranks', () => {
  const model = share.normalize({kind:'top', items:Array.from({length:10}, (_, i) => ({name:'Work '+i}))});
  const chosen = share.settings({template:'editorial', format:'story'});
  const plan = share.plan(model, chosen, 0);
  assert.ok(plan.items.every(row => row.rankSize >=120));
  assert.equal(plan.items[0].rule.y, plan.items[5].rule.y);
  assert.ok(plan.items[0].rule.x < plan.items[5].rule.x);
});

test('ticket reviews put the score in a separate admission stub', () => {
  const model = share.normalize({kind:'review', title:'Review', rating:0, items:[{image:'cover.webp'}]});
  for (const format of ['story','portrait','square']) {
    const plan = share.plan(model, share.settings({template:'ticket',format}), 0);
    assert.ok(plan.stub.x >= plan.caption.x+plan.caption.w);
    assert.ok(plan.score.x >= plan.stub.x);
    assert.ok(plan.ticket.y+plan.ticket.h < plan.footerY);
  }
});

test('poster collections reserve most of the art space for the lead and align the supporting strip', () => {
  const model = share.normalize({kind:'top',items:Array.from({length:10}, (_, i) => ({name:'Work '+i}))});
  for (const format of ['story','portrait','square']) {
    const {items} = share.plan(model,share.settings({template:'poster',format}),0);
    assert.ok(items[0].image.h > 3*items[1].image.h);
    assert.ok(items[0].image.w > 5*items[1].image.w);
    assert.ok(items.slice(1).every(row => row.image.y===items[1].image.y));
  }
});

test('shelf spines vary in thickness and keep a shared baseline', () => {
  const model = share.normalize({kind:'list',items:Array.from({length:10}, (_, i) => ({name:'Book '+i}))});
  const {items} = share.plan(model,share.settings({template:'shelf',format:'story'}),0);
  assert.ok(new Set(items.slice(0,5).map(row => row.image.w)).size >= 4);
  assert.ok(items.every(row => row.image.y+row.image.h===row.floor));
  assert.ok(items[5].image.y-items[0].floor < 110);
});

test('a full cover grid uses the same small gutter between tiles in every format', () => {
  const model = share.normalize({kind:'top',items:Array.from({length:9}, (_, i) => ({name:'Work '+i}))});
  for (const format of ['story','portrait','square']) {
    const {items} = share.plan(model,share.settings({template:'grid',format}),0);
    assert.equal(items[0].image.x,72);
    assert.ok(items[1].image.x-items[0].image.x-items[0].image.w <= 16);
    assert.ok(items[3].image.y-items[0].caption.y-items[0].caption.h <= 16);
  }
});

test('night print gives ranked art and type adjacent lanes and closes the story row gaps', () => {
  const model = share.normalize({kind:'top',items:Array.from({length:6}, (_, i) => ({name:'Character '+i}))});
  const {items} = share.plan(model,share.settings({template:'night',format:'story'}),0);
  assert.ok(items.every(row => row.rankBox.x >= row.image.x+row.image.w));
  assert.ok(items[2].image.y-items[0].image.y-items[0].image.h < 26);
});

test('recap layouts position the chapter metric and activity differently and retain every stat', () => {
  for (const subject of ['year','month']) for (const format of ['story','portrait','square']) {
    const stats = Array.from({length:subject==='year'?4:3}, (_, i) => ({value:100-i,label:'Metric '+i}));
    const model = share.normalize({kind:'recap',subject,stats,activity:[8,0,4,null],items:subject==='year'?[{name:'Cover'}]:[]});
    const layouts = share.templates.map(({id})=>share.plan(model,share.settings({template:id,format}),0));
    assert.equal(new Set(layouts.map(({recap})=>JSON.stringify([recap.stats[0],recap.chart]))).size,6);
    for (const {recap,footerY} of layouts) {
      assert.equal(recap.stats.length,stats.length);
      for (const r of [...recap.stats,recap.chart]) {
        assert.ok(r.w>0&&r.h>0&&r.y+r.h<=footerY);
      }
    }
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
  const model = share.normalize({kind:'review', title:'Kaisou Toshi Danpenshuu', rating:4, items:[{image:'cover.webp'}]});
  const chosen = share.settings({template:'night', format:'story'});
  const calls = [];
  const base = {measureText(value) { return {width:value.length*Number(/(\d+)px/.exec(this.font)[1])*.55}; }, fillText(value) { calls.push(value); }};
  const ctx = new Proxy(base, {get: (t, k) => k in t ? t[k] : () => ({data: new Uint8ClampedArray(4)})});
  const image = {naturalWidth:360, naturalHeight:540, width:360, height:540};
  share.draw(ctx, model, chosen, {plan:share.plan(model, chosen, 0), images:[image]}, share.palette(chosen), 'en');
  assert.ok(calls.includes('Danpenshuu'), calls.join(' | '));
});
