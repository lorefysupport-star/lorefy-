const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const read = p => fs.readFileSync(path.join(__dirname, '..', p), 'utf8');
const studio = require('../modules/lorefy-decoration-studio.js'), frame = require('../modules/lorefy-frame-motion.js');
const CRAFTED = ['garden', 'patchwork', 'dawn', 'dusk'], DRAWN = [...CRAFTED, 'frog-hat', 'baby-dragon', 'mushroom-elf', 'space-cat'];
const owner = '11111111-1111-4111-8111-111111111111';

// A 2D context that accepts every call, so paint() can run without a browser.
function context() {
  const gradient = { addColorStop() {} }, calls = { n: 0 };
  return new Proxy({ calls, canvas: {} }, { get: (t, k) => k in t ? t[k] : k.startsWith('create') ? () => gradient : k === 'getTransform' ? () => ({ a: 1, d: 1, e: 0, f: 0 }) : () => { calls.n++; }, set: () => true });
}

test('the Studio packs sell for Ink, carry all five parts and use toolbar-safe geometry', () => {
  assert.deepEqual(studio.ids, [...DRAWN, 'mochi-cat', 'berry-bear', 'bubble-axolotl', 'snow-penguin', 'frost-stag', 'snow-village']);
  for (const pack of studio.packs) {
    // The four redrawn packs keep the ids they had when they were free.
    assert.equal(pack.id, (CRAFTED.includes(pack.artId) ? 'crafted-' : 'studio-') + pack.artId);
    assert.ok(pack.inkPrice > 0, pack.id + ' has no price');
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

// The module in a pretend browser: images are ready at once and every requested file is noted.
function browser() {
  const files = new Set(), root = { LorefyFrameMotion: frame, document: { documentElement: { getAttribute: () => null } },
    Image: class { constructor() { this.complete = true; this.naturalWidth = 1; } set src(v) { files.add(this.file = v.split('?')[0]); if (this.onload) this.onload(); } decode() { return Promise.resolve(); } } };
  for (const name of ['live', 'decoration']) vm.runInNewContext(read('modules/lorefy-' + name + '-studio.js'), { window: root });
  return { studio: root.LorefyDecorationStudio, files };
}

test('every picture the renderer asks for ships with the app', async () => {
  const { studio: live, files } = browser();
  for (const id of live.ids) { await live.load(id); for (const kind of ['avatar', 'page', 'effect']) live.paint(context(), id, kind, 2, 390, 600); }
  assert.ok(files.size > 50, 'only ' + files.size + ' pictures were requested');
  for (const file of files) assert.ok(fs.statSync(path.join(__dirname, '..', file)).size > 1000, file);
});

test('characters act through many drawn pictures and never stand still', () => {
  const { studio: live } = browser(), POSED = { 'frost-stag': 2 };
  for (const id of [...DRAWN, 'mochi-cat', 'berry-bear', 'bubble-axolotl', 'snow-penguin', 'frost-stag', 'snow-village']) {
    const pictures = new Map(), moves = new Set();
    for (let t = 0; t < 24; t += 0.1) {
      const c = context(); let log = '';
      live.paint(new Proxy(c, { get: (o, k) => k === 'drawImage' ? (img, ...a) => { if (a.length === 8) { pictures.set(img.file, (pictures.get(img.file) || new Set()).add(a[0] + ',' + a[1])); log += a[0] + ',' + a[1]; } }
        : k === 'rotate' || k === 'scale' ? (...a) => { log += a.map(n => n.toFixed(3)); } : o[k], set: () => true }), id, 'avatar', t, 400, 400);
      moves.add(log);
    }
    const most = Math.max(...[...pictures].filter(([file]) => /-(frames|play|cast)\./.test(file)).map(([, cells]) => cells.size));
    assert.ok(most >= (POSED[id] || 11), id + ' shows only ' + most + ' pictures');
    assert.ok(moves.size > 180, id + ' stands still');
  }
});

function shopRoot(mode, refs = []) {
  const values = {}, window = { LorefyBackend: { mode, user: { id: owner }, push: async () => true, getInkDecorations: async () => refs },
    localStorage: { getItem: k => values[k] || null, setItem: (k, v) => values[k] = v }, dispatchEvent: () => {}, CustomEvent: class {} };
  window.LorefyDecorationStudio = studio;
  vm.runInNewContext(read('modules/lorefy-profile-shop.js'), { window, URLSearchParams });
  return { shop: window.LorefyProfileShop, values };
}

test('a pack is applied only once bought, the once-free ones included', async () => {
  for (const id of ['studio-baby-dragon', 'crafted-garden']) {
    let { shop, values } = shopRoot('live');
    await assert.rejects(shop.applyDecoration(id, 'all', owner), /PURCHASE_REQUIRED/); assert.deepEqual(values, {});
    ({ shop, values } = shopRoot('live', [id]));
    const result = await shop.applyDecoration(id, 'all', owner);
    assert.deepEqual(JSON.parse(JSON.stringify(result.decoration)), { frame: id, page: id, effect: id, nameplate: id, theme: id });
    await shop.applyDecoration(id, 'theme', owner);
    assert.equal(shop.readDecoration({ getItem: k => values[k] }, owner).theme, id);
  }
});

test('cut-out positions match the shipped sheets', () => {
  const size = name => { const b = fs.readFileSync(path.join(__dirname, '..', 'launch/decorations/live', name + '.webp')); assert.equal(b.toString('latin1', 12, 16), 'VP8X', name); return [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1]; };
  const { PACKS } = require('../modules/lorefy-live-studio.js')({});
  for (const p of Object.values(PACKS)) {
    const rects = Object.values(p.parts), [w, h] = size(p.art + '-parts');
    assert.deepEqual(size(p.art + '-frames'), p.cell.map(n => n * 4), p.art + ' frames');
    assert.equal(Math.max(...rects.map(([, y, , high]) => y + high)), h, p.art + ' parts are from another cut');
    assert.ok(rects.every(([x, , wide]) => x + wide <= w), p.art + ' parts leave the sheet');
  }
});
