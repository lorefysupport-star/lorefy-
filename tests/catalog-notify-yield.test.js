const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const loader = read('modules/lorefy-catalog-loader.js');

test('a loaded catalog part is handled in separate idle steps, not one long task', () => {
  const notify = loader.slice(loader.indexOf('function notify(part)'), loader.indexOf('function scheduleNotify('));
  const check = notify.indexOf('checkNewWorks'), organize = notify.indexOf('organizeCatalog('), refresh = notify.indexOf('__lorefyRefresh()');
  assert.ok(check > 0 && organize > check && refresh > organize, 'check, then identity, then refresh');
  assert.match(notify, /steps = \[checkNewWorks, function \(\) \{\s*if \(!workerCatalogReady && global\.LorefyCatalogIdentity/);
  assert.match(notify, /if \(index \+ 1 < steps\.length\) idle\(function \(\) \{ run\(index \+ 1\); \}\);/);
});

// Runs the loader's own check against the real rule files.
function checker(works) {
  const box = { console, setTimeout, URL, LorefyMangaData: works };
  box.window = box; vm.createContext(box);
  for (const file of ['modules/lorefy-catalog-data.js', 'modules/lorefy-catalog-policy.js', 'modules/lorefy-comics-taxonomy.js', 'uploads/lorefy-catalog-quality.js', 'modules/lorefy-catalog-identity.js']) vm.runInContext(read(file), box);
  box.sizes = [];
  vm.runInContext(`(function () {
    var global = window, workerCatalogReady = false, CHECK_SLICE_MS = 8, checkedWorks = new WeakSet(LorefyMangaData);
    var apply = LorefyCatalogQuality.apply;
    LorefyCatalogQuality.apply = function (rows) { sizes.push(rows.map(function (work) { return work.id; })); return apply(rows); };
    ${loader.slice(loader.indexOf('  function inSlices('), loader.indexOf('  // Yielding between the steps'))}
    window.check = checkNewWorks;
    window.organize = function () {
      LorefyCatalogIdentity.organizeCatalog(LorefyMangaData, { aliases: {}, onMerge: function (work) { checkedWorks.delete(work); } });
    };
  })()`, box);
  return box;
}

test('only works that just arrived are checked, in small batches, and refused ones leave the catalog', async () => {
  const box = checker([{ id: 'old', title: 'Old', type: 'مانجا', genres: [] }]);
  for (let i = 0; i < 200; i++) box.LorefyMangaData.push({ id: 'new-' + i, title: 'New ' + i + ' Tale', type: 'مانجا', genres: i === 7 ? ['Hentai'] : [] });
  await box.check();
  assert.equal(box.sizes.flat().length, 200);
  assert.ok(!box.sizes.flat().includes('old'));
  assert.ok(box.sizes.every(batch => batch.length <= 40));
  assert.equal(box.LorefyMangaData.length, 200);
  assert.ok(!box.LorefyMangaData.some(work => work.id === 'new-7'));
  box.sizes.length = 0; await box.check();
  assert.equal(box.sizes.length, 0, 'nothing new, nothing to check');
});

test('a work that absorbed a duplicate is checked again', async () => {
  const box = checker([{ id: 'mal-manga-1', title: 'Twin', auth: 'Same Author', yr: 2001, type: 'مانجا', genres: [], malId: 1 }]);
  box.LorefyMangaData.push({ id: 'md-1', title: 'Twin', auth: 'Same Author', yr: 2001, type: 'مانجا', genres: [], malId: 1 });
  await box.check(); box.organize(); assert.equal(box.LorefyMangaData.length, 1);
  box.sizes.length = 0; await box.check();
  assert.deepEqual([...box.sizes.flat()], [box.LorefyMangaData[0].id]);
});

test('a graphic edition that arrives later still turns its original back into a novel', async () => {
  const original = { id: 'ol-comics-works-1', title: 'Fixture Fowl', auth: 'A Writer', yr: 2001, type: 'كوميكس', pl: 'Open Library Comics', genres: [] };
  const box = checker([]); box.LorefyMangaData.push(original); await box.check();
  assert.equal(original.type, 'كوميكس');
  box.LorefyMangaData.push({ id: 'ol-comics-works-2', title: 'Fixture Fowl: The Graphic Novel', auth: 'A Writer', yr: 2007, type: 'كوميكس', pl: 'Open Library Comics', genres: [] });
  await box.check();
  assert.equal(original.type, 'رواية');
});
