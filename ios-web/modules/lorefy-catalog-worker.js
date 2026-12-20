"use strict";

self.window = self;
importScripts(
  "lorefy-catalog-data.js?v=20261214-pack-01",
  "lorefy-catalog-identity.js?v=20261220-android-discord-01",
  "lorefy-catalog-policy.js?v=20261206-speed-v1",
  "lorefy-cover-api.js?v=20261214-cooldown-01",
  "lorefy-comics-taxonomy.js?v=20261212-smooth-01",
  "lorefy-bibliographic-overrides.js?v=20261206-speed-v1",
  "../uploads/lorefy-editorial-picks.js?v=20261206-catalog-v2",
  "../uploads/lorefy-catalog-quality.js?v=20261203-catalog-gcd-v1"
);

// Larger, acknowledged batches reduce message overhead without doing catalog
// parsing on the UI thread.
var batchSize = 240;
var waitingForAck = null;
var stopped = false;
var started = false;

function sourceUrl(part, version) {
  var name = "lorefy-data-part" + String(part).padStart(2, "0") + ".js?v=" + encodeURIComponent(version || "");
  return new URL("../uploads/" + name, self.location.href).toString();
}

function waitForAck() {
  return new Promise(function (resolve) { waitingForAck = resolve; });
}

async function loadCatalog(parts, version) {
  try {
    var records = [];
    var aliases = {};
    for (var index = 0; index < parts.length && !stopped; index += 1) {
      var part = Number(parts[index]);
      var runtimeUrl = sourceUrl(part, version).replace("/uploads/", "/uploads/catalog-runtime/").replace(".js?", ".json?");
      var response = await fetch(runtimeUrl, { cache: "default" });
      var partRecords = response.ok ? await response.json() : null;
      // Native builds store just the fields that differ from the offline
      // detail shard. The ordinary web worker still reads the original array.
      if (!response.ok || (partRecords && partRecords.format === 1)) {
        response = await fetch(sourceUrl(part, version), { cache: "default" });
        if (!response.ok) throw new Error("catalog part " + String(part) + " returned " + String(response.status));
        var originals = self.LorefyCatalogData.extractCatalogRecords(await response.text());
        partRecords = partRecords ? self.LorefyCatalogData.expandCatalogRows(partRecords, originals) : originals;
      }
      if (!Array.isArray(partRecords)) throw new Error("invalid catalog part " + String(part));
      Array.prototype.push.apply(records, partRecords);
    }
    if (stopped) return;
    self.LorefyEditorialCatalog.apply(records, true);
    self.LorefyCatalogQuality.apply(records);
    self.LorefyCatalogIdentity.organizeCatalog(records, { aliases: aliases });
    records = self.LorefyCatalogData.prepareCatalogRecords(records);
    for (var offset = 0; offset < records.length && !stopped; offset += batchSize) {
      self.postMessage({ type: "records", records: records.slice(offset, offset + batchSize) });
      await waitForAck();
    }
    if (!stopped) self.postMessage({ type: "complete", parts: parts, aliases: aliases });
  } catch (error) {
    self.postMessage({ type: "error", message: String(error && error.message || error) });
  }
}

self.addEventListener("message", function (event) {
  var message = event.data || {};
  if (message.type === "ack" && waitingForAck) {
    var resolve = waitingForAck;
    waitingForAck = null;
    resolve();
    return;
  }
  if (message.type === "stop") {
    stopped = true;
    if (waitingForAck) {
      var pending = waitingForAck;
      waitingForAck = null;
      pending();
    }
    return;
  }
  if (message.type === "load" && !started) {
    started = true;
    loadCatalog(Array.isArray(message.parts) ? message.parts : [], message.version || "");
  }
});
