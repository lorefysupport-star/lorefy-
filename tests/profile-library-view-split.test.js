const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const views = require('../modules/lorefy-library-view.js');
const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');

function storage(seed) {
  const data = Object.assign({}, seed);
  return { data, getItem: key => key in data ? data[key] : null, setItem(key, value) { data[key] = String(value); } };
}

test('profile shelf and Library page keep separate view settings', () => {
  const store = storage({ 'lorefy.library.view.v1': 'stack' });
  assert.equal(views.savedPageMode(store), 'stack', 'an unset Library page keeps the choice made before the split');
  assert.equal(views.setPageMode('mosaic', store), true);
  assert.equal(store.data[views.PAGE_KEY], 'mosaic');
  assert.equal(views.savedMode(store), 'stack', 'the Library page does not change the profile');
  assert.equal(views.setMode('spines', store), true);
  assert.equal(views.savedPageMode(store), 'mosaic', 'the profile does not change the Library page');
  assert.equal(views.savedPageMode(storage({ [views.PAGE_KEY]: 'bogus' })), 'grid');
  const fresh = storage({ 'lorefy.library.view.v1': 'flow' });
  views.setMode('stack', fresh);
  assert.equal(views.savedPageMode(fresh), 'flow', 'changing the profile first keeps the Library page on its old view');
});

test('the Library page switcher writes only its own key and both keys sync', () => {
  const source = read('modules/lorefy-library-view.js');
  assert.match(source, /if \(setPageMode\(option\.mode, storage\)\) mount\(doc, storage\);/);
  assert.match(read('backend/lorefy-backend.js'), /"lorefy\.library\.view\.v1",\s*"lorefy\.library\.page\.view\.v1",/);
  const settings = read('modules/lorefy-interface-settings.js');
  assert.match(settings, /text\('عرض البروفايل','Profile shelf'\)/);
  assert.match(settings, /flow:'GalleryHorizontal',stack:'Layers',mosaic:'LayoutDashboard'/);
});

test('leaving the showcase removes its marks from cards', () => {
  const make = () => {
    const classes = new Set(), attributes = {}, style = {};
    return { classes, attributes, style, children: [], className: '',
      classList: { toggle(name, on) { on ? classes.add(name) : classes.delete(name); }, contains: name => classes.has(name) },
      setAttribute(name, value) { attributes[name] = String(value); }, getAttribute: name => attributes[name] || null,
      removeAttribute(name) { delete attributes[name]; },
      appendChild(node) { node.parentNode = this; this.children.push(node); },
      removeChild(node) { this.children.splice(this.children.indexOf(node), 1); },
      querySelector(selector) { return this.children.find(node => '.' + node.className === selector) || (selector === 'img' ? this.img : null); } };
  };
  const doc = { createElement: make };
  const container = make(), card = make(), cover = make();
  cover.className = 'cover'; card.appendChild(cover); card.img = { parentElement: cover, alt: 'Dune' };
  card.style.setProperty = function (name, value) { this[name] = value; };
  card.style.removeProperty = function (name) { delete this[name]; };
  views.syncShowcaseCards(doc, container, [card], true);
  assert.equal(card.classList.contains('lf-showcase-book'), true);
  assert.ok(card.querySelector('.lf-showcase-caption'));
  card.querySelector = selector => selector === '.lf-showcase-cover' ? cover : card.children.find(node => '.' + node.className === selector) || null;
  views.syncShowcaseCards(doc, container, [card], false);
  assert.equal(card.classList.contains('lf-showcase-book'), false);
  assert.equal(cover.classList.contains('lf-showcase-cover'), false);
  assert.equal(card.getAttribute('data-showcase-position'), null);
  assert.equal(card.style['--showcase-row'], undefined);
  assert.equal(card.children.some(node => node.className === 'lf-showcase-caption'), false);
});

test('favorites stay on the overview tab and the shelf shows only real books', () => {
  const css = read('styles/lorefy-library-views.css');
  const layer = css.slice(css.indexOf('@layer lorefy-screens'));
  assert.match(layer, /\.lf-profile-page\[data-profile-section\]:not\(\[data-profile-section='overview'\]\) > \.lf-profile-favorites:not\(\.lf-profile-top-characters-grid\),\s*\.lf-profile-page > \.lf-profile-favorites\.is-spine-view > \.is-empty-spine \{ display: none !important; \}/);
  assert.match(layer, /:is\(\.lf-library-grid, \.lf-profile-page > \.lf-profile-favorites\)\.is-showcase-view \.lf-showcase-caption::after \{ content: none !important; \}/);
});

test('new libraries default to Flow and keep all fourteen layouts private to the page',()=>{
  const store=storage({});
  assert.equal(views.savedPageMode(store),'flow');
  views.setMode('stack',store);
  assert.equal(views.savedPageMode(store),'flow');
  const layouts=views.pageOptions('en').map(x=>x.mode);
  assert.equal(new Set(layouts).size,14);
  assert.deepEqual(views.pageOptions('ar').map(x=>x.mode),layouts);
  for(const name of layouts){
    assert.equal(views.setPageMode(name,store),true);
    assert.equal(views.savedPageMode(store),name);
    assert.equal(views.savedMode(store),'stack');
  }
  for(const name of ['deck','fan','gallery','film','orbit','cinema','wood']){
    assert.equal(views.normalizeMode(name),'grid');
    assert.ok(!views.options('en').some(o=>o.mode===name));
  }
});
test('cover navigation uses the measured offset in either reading direction',()=>{
  for(const direction of [-1,1]){
    let target;
    const grid={scrollLeft:direction*100,scrollTo:o=>target=o.left,
      getBoundingClientRect:()=>({left:20,width:400}),
      children:[{getBoundingClientRect:()=>({left:140+direction*80,width:160})}]};
    views.stepTo(grid,0,true);
    assert.equal(target,direction*180);
  }
});
