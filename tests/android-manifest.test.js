const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const manifest = fs.readFileSync(path.join(__dirname, "..", "android", "app", "src", "main", "AndroidManifest.xml"), "utf8");

test("Android keeps reader data out of cloud and device-transfer backups", () => {
  assert.match(manifest, /android:allowBackup="false"/);
});
