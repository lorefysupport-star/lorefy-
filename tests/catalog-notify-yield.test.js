const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

test('a loaded catalog part re-checks the catalog in separate idle steps, not one long task', () => {
  const source = fs.readFileSync(path.join(__dirname, '../modules/lorefy-catalog-loader.js'), 'utf8');
  const notify = source.slice(source.indexOf('function notify(part)'), source.indexOf('function scheduleNotify('));
  const quality = notify.indexOf('LorefyCatalogQuality.apply'), organize = notify.indexOf('organizeCatalog('), refresh = notify.indexOf('__lorefyRefresh()');
  assert.ok(quality > 0 && organize > quality && refresh > organize, 'quality, then identity, then refresh');
  // Each whole-catalog pass is its own step, and the runner yields with idle() between steps.
  assert.match(notify, /\}, function \(\) \{\s*if \(!workerCatalogReady && global\.LorefyCatalogIdentity/);
  assert.match(notify, /if \(index \+ 1 < steps\.length\) idle\(function \(\) \{ run\(index \+ 1\); \}\);/);
});
