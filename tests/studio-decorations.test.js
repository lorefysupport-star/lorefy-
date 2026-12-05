const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const read = p => fs.readFileSync(path.join(__dirname, '..', p), 'utf8');
const studio = require('../modules/lorefy-decoration-studio.js'), frame = require('../modules/lorefy-frame-motion.js');
const owner = '11111111-1111-4111-8111-111111111111';

// A 2D context that accepts every call, so paint() can run without a browser.
function context() {
  const gradient = { addColorStop() {} }, calls = { n: 0 };
  return new Proxy({ calls, canvas: {} }, { get: (t, k) => k in t ? t[k] : k.startsWith('create') ? () => gradient : () => { calls.n++; }, set: () => true });
}

test('six Studio packs sell for Ink, carry all five parts and use toolbar-safe geometry', () => {
  assert.deepEqual(studio.ids, ['ink-dragon', 'celestial-library', 'phoenix-ember', 'aurora-crystal', 'moon-koi', 'star-grimoire']);
  for (const pack of studio.packs) {
    assert.equal(pack.renderer, 'studio'); assert.equal(pack.inkPrice, 600); assert.equal(pack.free, false); assert.equal(pack.productId, undefined);
    assert.deepEqual(Array.from(pack.parts), ['frame', 'page', 'effect', 'nameplate', 'theme']);
    for (const w of [320, 390, 440, 768]) assert.equal(studio.layout(pack.artId, w, 844).line, frame.profileHeader(w).line);
  }
  assert.throws(() => studio.layout('unknown', 390, 844));
});

test('every pack paints its avatar, page and effect at every moment without errors', () => {
  for (const id of studio.ids) for (const kind of ['avatar', 'page', 'effect']) for (const t of [0.5, 1.4, 3, 9]) {
    const c = context(); studio.paint(c, id, kind, t, 390, 600); assert.ok(c.calls.n > 0, id + ' ' + kind + ' drew nothing');
  }
});

test('painted packs ship every layer the renderer asks for', () => {
  for (const art of ['koi', 'grimoire']) for (const layer of ['back', 'front', 'emblem', 'corner'])
    assert.ok(fs.statSync(path.join(__dirname, '..', 'launch/decorations/studio', art + '-' + layer + '.webp')).size > 1000, art + '-' + layer);
});

function shopRoot(mode, refs = []) {
  const values = {}, window = { LorefyBackend: { mode, user: { id: owner }, push: async () => true, getInkDecorations: async () => refs },
    localStorage: { getItem: k => values[k] || null, setItem: (k, v) => values[k] = v }, dispatchEvent: () => {}, CustomEvent: class {} };
  vm.runInNewContext(read('modules/lorefy-profile-shop.js'), { window, URLSearchParams });
  assert.equal(window.LorefyProfileShop.installStudioCollections(studio), true);
  return { shop: window.LorefyProfileShop, values };
}

test('the store lists Studio first, prices it in Ink and applies it only once bought', async () => {
  const id = 'studio-phoenix-ember';
  let { shop, values } = shopRoot('live');
  assert.equal(shop.offered[0].renderer, 'studio');
  assert.equal(shop.priceLabel(shop.findBundle(id), 'en'), '600 Ink');
  assert.match(shop.priceLabel(shop.findBundle(id), 'ar'), /حبر$/);
  await assert.rejects(shop.applyDecoration(id, 'all', owner), /PURCHASE_REQUIRED/); assert.deepEqual(values, {});
  ({ shop, values } = shopRoot('live', [id]));
  const result = await shop.applyDecoration(id, 'all', owner);
  assert.deepEqual(JSON.parse(JSON.stringify(result.decoration)), { frame: id, page: id, effect: id, nameplate: id, theme: id });
  await shop.applyDecoration(id, 'theme', owner);
  assert.equal(shop.readDecoration({ getItem: k => values[k] }, owner).theme, id);
});
