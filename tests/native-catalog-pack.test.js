const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const catalog = require("../modules/lorefy-catalog-data");
const root = path.join(__dirname, "..");

test("native cards preserve order and independent mutable fields when rules drop or reorder works", async () => {
  const { packRows } = await import("../tools/pack-native-catalog.mjs");
  const source = [{ id: "a", title: "قبل" }, { id: "ignored" }, { id: "b", title: "بعد" }];
  const cards = [
    { id: "b", title: "بعد", progress: { n: 0 }, eligible: false, genres: ["أدب"] },
    { id: "a", title: "تغيير", progress: { n: 0 }, eligible: true, genres: ["أدب"] }
  ];
  const loaded = catalog.expandCatalogRows(JSON.parse(JSON.stringify(packRows(cards, source))), source);
  assert.equal(JSON.stringify(loaded), JSON.stringify(cards));
  loaded[0].progress.n++;
  loaded[0].genres.push("test");
  assert.deepEqual(loaded[1], cards[1]);
  assert.throws(() => packRows(cards, []), /Missing offline work/);
});

test("native direct links execute offline and hydrate the exact same rows without an extra decoder request", () => {
  const source = path.join(root, "uploads"), bundle = path.join(root, "ios-web", "uploads");
  const name = "lorefy-data-part18.js";
  const raw = fs.readFileSync(path.join(source, name), "utf8");
  const packed = fs.readFileSync(path.join(bundle, name), "utf8");
  const expected = JSON.stringify(catalog.extractCatalogRecords(raw));
  const window = { LorefyMangaData: [] };
  vm.runInNewContext(packed, { window }, { codeGeneration: { strings: false, wasm: false } });
  assert.equal(JSON.stringify(window.LorefyMangaData), expected);
  assert.equal(JSON.stringify(catalog.extractCatalogRecords(packed)), expected);
  for (const part of ["01", "03", "05", "08"]) {
    const boot = "lorefy-data-part" + part + ".js";
    assert.ok(fs.readFileSync(path.join(source, boot)).equals(fs.readFileSync(path.join(bundle, boot))));
  }
  const files = fs.readdirSync(source).filter(n => /^lorefy-data-part\d+\.js$/.test(n))
    .flatMap(n => [n, path.join("catalog-runtime", n.replace(/\.js$/, ".json"))]);
  const size = dir => files.reduce((n, file) => n + fs.statSync(path.join(dir, file)).size, 0);
  assert.ok(size(bundle) < size(source) * 0.55, "native shards should remain under 55% of the two original sets");
});

test("catalog worker loads native deltas, standalone web arrays and missing-array fallback", async () => {
  const worker = fs.readFileSync(path.join(root, "modules", "lorefy-catalog-worker.js"), "utf8");
  for (const mode of ["packed", "web", "fallback"]) {
    const folder = mode === "packed" ? path.join(root, "ios-web") : root;
    const messages = [], requests = [];
    const self = {
      location: { href: "capacitor://localhost/modules/lorefy-catalog-worker.js" },
      addEventListener() {}, postMessage(message) { messages.push(message); queueMicrotask(() => context.waitingForAck?.()); },
      LorefyCatalogData: { ...catalog, prepareCatalogRecords: records => records },
      LorefyEditorialCatalog: { apply() {} }, LorefyCatalogQuality: { apply() {} },
      LorefyCatalogIdentity: { organizeCatalog() {} }
    };
    const context = vm.createContext({ self, URL, importScripts() {}, async fetch(url) {
      const file = new URL(url).pathname;
      requests.push(file);
      if (mode === "fallback" && file.endsWith(".json")) return { ok: false };
      const text = fs.readFileSync(path.join(folder, file), "utf8");
      return { ok: true, json: () => JSON.parse(text), text: () => text };
    } });
    vm.runInContext(worker, context);
    await context.loadCatalog([18], "fixture");
    const expected = mode === "fallback"
      ? catalog.extractCatalogRecords(fs.readFileSync(path.join(root, "uploads/lorefy-data-part18.js"), "utf8"))
      : JSON.parse(fs.readFileSync(path.join(root, "uploads/catalog-runtime/lorefy-data-part18.json"), "utf8"));
    assert.equal(messages.at(-1).type, "complete");
    assert.equal(JSON.stringify(messages.flatMap(m => m.records || [])), JSON.stringify(expected));
    assert.equal(requests.length, mode === "web" ? 1 : 2);
  }
});
