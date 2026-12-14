const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const RenderNode = require('./helpers/render-dom.js');

function homeFixture(lang, fetchRail) {
  const store = new Map();
  const frames = [];
  let now = 0;
  const document = {
    readyState: 'loading',
    documentElement: { lang },
    addEventListener() {},
    querySelector: () => screen,
    createElement: tag => new Node(tag),
    createTextNode: value => Object.assign(new Node('#text'), { textContent: value })
  };
  class Node extends RenderNode {
    set className(value) { this.attrs.class = value; }
    get previousElementSibling() {
      const siblings = this.parentNode.children;
      return siblings[siblings.indexOf(this) - 1];
    }
    getAttribute(key) { return this.attrs[key] ?? null; }
    hasAttribute(key) { return Object.hasOwn(this.attrs, key); }
    insertAdjacentElement(position, child) {
      assert.equal(position, 'afterend');
      const siblings = this.parentNode.children;
      this.parentNode.insertBefore(child, siblings[siblings.indexOf(this) + 1]);
    }
    querySelectorAll(selector) {
      if (selector.startsWith(':scope > ')) {
        return this.children.filter(node => node.classList.contains(selector.slice(10)));
      }
      if (selector === '.lf-social-header .lf-cinema-heading') return super.querySelectorAll('.lf-cinema-heading');
      if (selector === 'article.lf-community-review-post[data-review-id]') return super.querySelectorAll('.lf-community-review-post');
      if (selector === '.lf-community-author-row > span' || selector === '.lf-community-work-card img') return [];
      if (selector === '.lf-home-switch [data-view="community"]') {
        return super.querySelector('.lf-home-switch')?.querySelectorAll('[data-view]').filter(node => node.attrs['data-view'] === 'community') || [];
      }
      return super.querySelectorAll(selector);
    }
    contains(node) { return node === this || this.children.some(child => child.contains(node)); }
    focus() { document.activeElement = this; }
    scrollTo() {}
  }
  const heading = new Node('div', { class:'lf-cinema-heading' });
  const header = new Node('div', { class:'lf-social-header' }, [heading]);
  const review = new Node('article', { class:'lf-community-review-post', 'data-review-id':'review' }, [
    new Node('p', { class:'lf-community-review-copy', text:'Review excerpt' })
  ]);
  const page = new Node('div', { class:'lf-community-page' }, [review]);
  const screen = new Node('div', {}, [header, page]);
  const window = {
    document,
    localStorage: { getItem: key => store.get(key), setItem: (key, value) => store.set(key, value) },
    LorefyApiCatalog: { homeRail: fetchRail },
    requestAnimationFrame: callback => frames.push(callback)
  };
  vm.runInNewContext(fs.readFileSync('modules/lorefy-home-rails.js', 'utf8'), {
    window, Date: { now: () => now }
  });
  const enhance = window.LorefyHomeRails.enhance;
  async function flush() {
    await new Promise(resolve => setImmediate(resolve));
    while (frames.length) frames.shift()();
  }
  return {
    document, screen, enhance, flush, window,
    advanceHour() { now += 3600001; },
    async paint() {
      enhance();
      await flush();
    }
  };
}

const discoveryWork = title => [{ work:{ id:'fixture', title, ar:title }, start:{ year:2026 } }];

test('rating colour tiers follow the 0-5 feather scale',()=>{
 const window={document:{readyState:'loading',addEventListener(){},documentElement:{lang:'ar'}}};
 vm.runInNewContext(fs.readFileSync('modules/lorefy-home-rails.js','utf8'),{window});
 const tier=window.LorefyHomeRails.tier;
 assert.deepEqual([5,4.25,4,3.5,3.25,2.5,2.25,0].map(tier),['top','top','high','high','mid','mid','low','low']);
});

test('trending badges compare with the list as it was before it last changed',()=>{
 const store={};
 const window={document:{readyState:'loading',addEventListener(){},documentElement:{lang:'ar'}},
  localStorage:{getItem:k=>k in store?store[k]:null,setItem:(k,v)=>{store[k]=v;}}};
 vm.runInNewContext(fs.readFileSync('modules/lorefy-home-rails.js','utf8'),{window});
 const rows=ids=>ids.map(id=>({work:{id}})),moves=window.LorefyHomeRails.rankMoves;
 assert.deepEqual({...moves(rows([1,2,3]))},{}); // first visit: nothing to compare
 assert.deepEqual({...moves(rows([3,1,4]))},{3:2,1:-1,4:'new'});
 assert.deepEqual({...moves(rows([3,1,4]))},{3:2,1:-1,4:'new'}); // same list again keeps the same badges
});

test('home rails query AniList without the null date filter it rejects, and drop old series',()=>{
 const src=fs.readFileSync('modules/lorefy-api-catalog.js','utf8'),start=src.indexOf('function homeRail('),body=src.slice(start,src.indexOf('global.LorefyApiCatalog',start));
 assert.doesNotMatch(body,/since:\s*null/);
 assert.match(body,/< variables\.since\) return null/);
});

test('view-hiding rules share the home-cinema layer so its layered !important cannot override them',()=>{
 const css=fs.readFileSync('styles/lorefy-home-rails.css','utf8');
 const layer=css.slice(css.indexOf('@layer lorefy-home-cinema'));
 assert.match(layer,/data-home-view="home"\] > \.lf-community-page > :not\(\.lf-friend-activity\)/);
 assert.match(fs.readFileSync('index.html','utf8'),/modules\/lorefy-home-rails\.js\?v=[^"]+"[\s\S]*styles\/lorefy-home-rails\.css/);
});

test('Home discovery exposes localized native buttons for releases, trends and review excerpts', async () => {
  for (const [lang, title, open] of [['ar', 'عمل', 'فتح '], ['en', 'Work', 'Open ']]) {
    const fixture = homeFixture(lang, async () => discoveryWork(title));
    await fixture.paint();
    const buttons = ['.lf-hr-spot', '.lf-hr-chart-row', '.lf-hr-quote'].map(selector => fixture.screen.querySelector(selector));
    for (const button of buttons) {
      assert.equal(button.tag, 'button');
      assert.equal(button.getAttribute('role'), null);
    }
    assert.equal(buttons[0].getAttribute('aria-label'), open + title + (lang==='ar'?' بدأت 2026':' Started 2026'));
    assert.match(buttons[1].getAttribute('aria-label'), new RegExp(open + '1 ' + title));
    assert.match(buttons[2].textContent, /Review excerpt/);
  }
});

test('See more moves focus from the hidden Home action to the Community tab', async () => {
  const fixture = homeFixture('en', async () => []);
  await fixture.paint();
  const more = fixture.screen.querySelector('.lf-hr-more');
  more.focus();
  more.click();
  const selectedTab = fixture.screen.querySelector('.lf-home-switch [data-view="community"]');
  assert.equal(selectedTab.getAttribute('aria-selected'), 'true');
  assert.equal(fixture.document.activeElement === selectedTab, true);
});

test('same-size rail updates render after the reader leaves the focused card', async () => {
  let title = 'Original';
  const fixture = homeFixture('en', async () => discoveryWork(title));
  await fixture.paint();
  const card = fixture.screen.querySelector('.lf-hr-spot');
  card.focus();
  title = 'Refreshed';
  fixture.advanceHour();
  await fixture.paint();
  assert.equal(fixture.screen.querySelector('.lf-hr-spot') === card, true);
  fixture.document.activeElement = null;
  fixture.screen.querySelector('.lf-hr-rails').handlers.focusout();
  await fixture.flush();
  assert.equal(fixture.screen.querySelector('.lf-hr-spot').querySelector('strong').textContent, 'Refreshed');
});

test('a superseded Home request cannot repaint a newer response', async () => {
  let finishFirst;
  const fixture = homeFixture('en', async kind => {
    if (kind === 'trending') return [];
    if (!finishFirst) return new Promise(resolve => { finishFirst = resolve; });
    return discoveryWork('New response');
  });
  await fixture.paint();
  fixture.advanceHour();
  await fixture.paint();
  finishFirst(discoveryWork('Old response'));
  await fixture.flush();
  assert.equal(fixture.screen.querySelector('.lf-hr-spot').querySelector('strong').textContent, 'New response');
});

test('each failed Home rail offers its own retry while a successful empty rail stays quiet', async () => {
  for (const [lang, loading, error, retryLabel] of [
    ['en', 'Loading new releases…', 'Could not load new releases.', 'Retry new releases'],
    ['ar', 'جارٍ تحميل الإصدارات الجديدة…', 'تعذر تحميل الإصدارات الجديدة.', 'إعادة تحميل الإصدارات الجديدة']
  ]) {
    let attempts = 0;
    const fixture = homeFixture(lang, async kind => {
      if (kind === 'trending') return [];
      if (++attempts === 1) throw Error('Offline');
      return discoveryWork('Work');
    });
    fixture.enhance();
    assert.equal(fixture.screen.querySelectorAll('.lf-hr-status')[0]?.textContent, loading);
    await fixture.paint();
    assert.deepEqual(fixture.screen.querySelectorAll('.lf-hr-status').map(node => node.textContent), [error, '']);
    const retry = fixture.screen.querySelector('.lf-hr-retry');
    assert.equal(retry.getAttribute('aria-label'), retryLabel);
    retry.focus();
    retry.click();
    await fixture.paint();
    assert.equal(attempts, 2);
    const work = fixture.screen.querySelector('.lf-hr-spot');
    assert.ok(work);
    assert.equal(fixture.document.activeElement === work, true);
    assert.equal(fixture.screen.querySelector('.lf-hr-retry'), null);
  }
});

test('a failed releases request labels catalog picks honestly and keeps retry available', async () => {
  const fixture = homeFixture('en', async kind => {
    if (kind === 'fresh') throw Error('offline');
    return [];
  });
  fixture.window.LorefyMangaData = [{id:'local',title:'Local book',type:'رواية',sourceCoverUrl:'cover.jpg'}];
  await fixture.paint();
  assert.ok(fixture.screen.querySelector('.lf-hr-retry'));
  assert.match(fixture.screen.querySelector('.lf-hr-recovery').textContent, /From the catalog/);
  assert.equal(fixture.screen.querySelector('.lf-hr-spot').getAttribute('aria-label'), 'Open Novel Local book');
  assert.equal(fixture.screen.querySelector('.lf-release-controls'), null);
});

test('trending can expand and collapse without replacing the ranked works', async () => {
  const rows = Array.from({length:6}, (_,i) => ({work:{id:i+1,title:'Book '+i}, genres:[]}));
  const fixture = homeFixture('en', async kind => kind === 'trending' ? rows : []);
  await fixture.paint();
  const toggle = fixture.screen.querySelector('.lf-ranking-toggle');
  const rail = fixture.screen.querySelector('.lf-hr-chart');
  const first = rail.querySelector('.lf-hr-chart-row');
  for (const open of [true,false]) {
    toggle.click();
    assert.equal(toggle.getAttribute('aria-expanded'),String(open));
    assert.equal(rail.classList.contains('is-full'),open);
    assert.equal(rail.querySelector('.lf-hr-chart-row'),first);
    assert.equal(rail.querySelectorAll('.lf-hr-chart-row').length,6);
  }
});
