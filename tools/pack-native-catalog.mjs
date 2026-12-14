import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import catalog from "../modules/lorefy-catalog-data.js";

// A row stores its layout number followed by its variable cells. A layout
// entry is a key (next cell), [key, constant] or [key] (same source field).
// Keep the source index explicit because filtering changes card positions.
export function packRows(records, source) {
  const ids = source && new Map(source.map((record, index) => [record.id, index]));
  const layouts = [], indices = new Map();
  const rows = records.map(record => {
    const index = ids?.get(record.id);
    if (ids && index === undefined) throw new Error("Missing offline work: " + record.id);
    const base = source?.[index], cells = source ? [index] : [];
    const fields = Object.keys(record).map(key => {
      if (key === "__proto__") throw new Error("Invalid catalog field");
      const value = record[key];
      if (base && (value === base[key] || (typeof value === "object" &&
        JSON.stringify(value) === JSON.stringify(base[key])))) return [key];
      // Never share mutable objects between works.
      if (value === null || typeof value === "boolean" || value === "" || value === 0 ||
          (typeof value === "string" && value === records[0][key])) return [key, value];
      cells.push(value);
      return key;
    });
    const key = JSON.stringify(fields);
    if (!indices.has(key)) {
      indices.set(key, layouts.length);
      layouts.push(fields);
    }
    return [indices.get(key), ...cells];
  });
  return { format: 1, layouts, rows };
}

export function packNativeCatalog(sourceDir, outputDir) {
  let before = 0, after = 0, count = 0;
  const marker = "Array.prototype.push.apply(window.LorefyMangaData,";
  const parts = readdirSync(sourceDir).filter(name => /^lorefy-data-part\d+\.js$/.test(name));
  for (const name of parts) {
    const runtime = path.join("catalog-runtime", name.replace(/\.js$/, ".json"));
    const original = readFileSync(path.join(sourceDir, name), "utf8");
    const rows = catalog.extractCatalogRecords(original);
    if (!rows.length) throw new Error("Invalid offline catalog shard: " + name);
    const cards = readFileSync(path.join(sourceDir, runtime), "utf8");
    const delta = JSON.stringify(packRows(JSON.parse(cards), rows));
    // Preserve the boot and original featured parts verbatim. Later scripts
    // remain standalone for direct links, with no network or native codec.
    let script = original;
    if (Number(name.match(/\d+/)[0]) > 17) {
      const packed = original.slice(0, original.indexOf(marker)) +
        "window.LorefyCatalogExpand=window.LorefyCatalogExpand||" + catalog.expandCatalogRows.toString() + ";\n" +
        marker + "window.LorefyCatalogExpand(" + JSON.stringify(packRows(rows)) + "));\n";
      if (Buffer.byteLength(packed) < Buffer.byteLength(original)) script = packed;
    }
    // Require exact JSON including order, Unicode, nested data and omissions.
    const restored = catalog.extractCatalogRecords(script);
    if (JSON.stringify(restored) !== JSON.stringify(rows) ||
        JSON.stringify(catalog.expandCatalogRows(JSON.parse(delta), restored)) !== cards.trim()) {
      throw new Error("Native catalog round trip failed: " + name);
    }
    writeFileSync(path.join(outputDir, name), script);
    writeFileSync(path.join(outputDir, runtime), delta);
    count += restored.length;
    before += Buffer.byteLength(original) + Buffer.byteLength(cards);
    after += Buffer.byteLength(script) + Buffer.byteLength(delta);
  }
  console.log("Native catalog:", { parts: parts.length, count, before, after });
}
