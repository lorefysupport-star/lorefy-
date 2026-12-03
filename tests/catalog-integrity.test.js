'use strict';
// Whole-catalog checks on the checked-in runtime catalog, as the app shows it (after the quality layer):
// every import or refresh (tools/catalog-refresh.cjs) must leave all of these at zero.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const identity = require('../modules/lorefy-catalog-identity');
const refresh = require('../tools/catalog-refresh.cjs');

const root = path.join(__dirname, '..');
const runtime = path.join(root, 'uploads', 'catalog-runtime');
const rows = fs.readdirSync(runtime).filter(n => /^lorefy-data-part\d+\.json$/.test(n))
  .flatMap(n => JSON.parse(fs.readFileSync(path.join(runtime, n), 'utf8')));
vm.runInNewContext(fs.readFileSync(path.join(root, 'uploads', 'lorefy-catalog-quality.js'), 'utf8'), { window: { LorefyMangaData: rows } });
const covers = r => [r.sourceCoverUrl, r.cover, r.coverImage];
const offenders = (test) => rows.filter(test).slice(0, 5).map(r => r.id);

test('every work appears once', () => {
  const seen = new Set();
  assert.deepEqual(rows.filter(r => seen.has(r.id) || !seen.add(r.id)).slice(0, 5).map(r => r.id), []);
});

test('no invented counters, and every shown rating names its source', () => {
  assert.deepEqual(offenders(r => Number(r.weeklyReads) || Number(r.listAdds)), []);
  assert.deepEqual(offenders(r => Number(r.r) > 0 && !String(r.rSrc || '').trim()), []);
});

test('publication status is one of the known values or empty', () => {
  assert.deepEqual(offenders(r => !['', 'مكتملة', 'مستمرة', 'متوقفة', 'قادمة'].includes(r.st)), []);
});

test('no piracy or store covers, and no risky cover on a work the app suggests', () => {
  assert.deepEqual(offenders(r => covers(r).some(c => /freewebnovel|jarir/i.test(c || ''))), []);
  assert.deepEqual(offenders(r => (r._discoveryEligible || r._recommendationEligible) && covers(r).some(identity.isRiskyCover)), []);
});

test('every source log states its source, its terms or link, and for snapshot imports when and from what', () => {
  const dir = path.join(root, 'uploads', 'catalog-sources');
  for (const name of fs.readdirSync(dir).filter(n => n.endsWith('.json'))) {
    const log = JSON.parse(fs.readFileSync(path.join(dir, name), 'utf8'));
    assert.ok(log.source && (log.license || log.sourceUrl), name + ' names its source and licence or link');
    if (log.inputHash) assert.ok(log.retrievedAt, name + ' records when its snapshot was taken');
  }
});

test('the refresh runs every snapshot tool, sources before the fixes that read them', () => {
  for (const step of refresh.STEPS) {
    const source = fs.readFileSync(path.join(root, 'tools', step + '.cjs'), 'utf8');
    assert.match(source, /'--fetch'/, step);
    assert.match(source, /'--input'/, step);
  }
  const at = s => refresh.STEPS.indexOf(s);
  assert.ok(at('import-wikidata-comics') < at('import-openlibrary-comic-volumes'));
  assert.ok(at('import-openlibrary-comic-volumes') < at('fix-comic-types'));
});
