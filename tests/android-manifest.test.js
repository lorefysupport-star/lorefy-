const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const manifest = fs.readFileSync(path.join(__dirname, "..", "android", "app", "src", "main", "AndroidManifest.xml"), "utf8");

test("Android keeps reader data out of cloud and device-transfer backups", () => {
  assert.match(manifest, /android:allowBackup="false"/);
  assert.match(manifest, /android:fullBackupContent="false"/);
});

test("Android uses the available Play identity and keeps the registered OAuth callback", () => {
  const root = path.resolve(__dirname, "..");
  const gradle = fs.readFileSync(path.join(root, "android/app/build.gradle"), "utf8");
  const app = require("../app.json").expo;
  assert.equal(Number(gradle.match(/versionCode\s+(\d+)/)?.[1]), app.android.versionCode);
  assert.equal(gradle.match(/versionName\s+"([^"]+)"/)?.[1], app.version);
  const androidId = gradle.match(/applicationId\s+"([^"]+)"/)?.[1];
  assert.equal(androidId, "com.lorefy.reader");
  assert.equal(androidId, app.android.package);
  assert.equal(app.ios.bundleIdentifier, "com.lorefy.app");
  const strings = fs.readFileSync(path.join(root, "android/app/src/main/res/values/strings.xml"), "utf8");
  assert.doesNotMatch(strings, /name="package_name"/, "Gradle owns the Play identity");
  assert.ok(strings.includes('name="custom_url_scheme">com.lorefy.app</string>'));
  assert.ok(manifest.includes('android:scheme="@string/custom_url_scheme"'));
  assert.ok(manifest.includes('android:authorities="${applicationId}.fileprovider"'));
});

test("Android uses the adaptive feather launcher with legacy fallbacks", () => {
  for (const [attribute, name] of [["icon", "ic_launcher"], ["roundIcon", "ic_launcher_round"]]) {
    assert.ok(manifest.includes('android:' + attribute + '="@mipmap/' + name + '"'));
    for (const variant of ["mipmap-anydpi-v26/" + name + ".xml", name === "ic_launcher_round" ? "mipmap-anydpi/ic_launcher_round.xml" : "mipmap-mdpi/ic_launcher.png"]) {
      assert.ok(fs.existsSync(path.resolve(__dirname, "../android/app/src/main/res", variant)));
    }
  }
});

test("Android 12+ excludes local reading data from backup and device migration", () => {
  assert.match(manifest, /android:dataExtractionRules="@xml\/data_extraction_rules"/);
  const rules = fs.readFileSync(path.resolve(__dirname, "../android/app/src/main/res/xml/data_extraction_rules.xml"), "utf8");
  for (const mode of ["cloud-backup", "device-transfer"]) {
    const block = rules.split("<" + mode + ">")[1]?.split("</" + mode + ">")[0];
    for (const domain of ["root", "file", "database", "sharedpref", "external", "device_root", "device_file", "device_database", "device_sharedpref"]) {
      assert.ok(block?.includes('<exclude domain="' + domain + '" path="."'), mode + " " + domain);
    }
  }
});

test("legacy round launcher reuses the feather and Cordova retains its runtime configuration", () => {
  const res = path.resolve(__dirname, "../android/app/src/main/res");
  const round = fs.readFileSync(path.join(res, "mipmap-anydpi/ic_launcher_round.xml"), "utf8");
  assert.match(round, /android:shape="oval"/);
  assert.match(round, /android:src="@mipmap\/ic_launcher_foreground"/);
  for (const density of ["mdpi", "hdpi", "xhdpi", "xxhdpi", "xxxhdpi"]) {
    assert.ok(fs.existsSync(path.join(res, "mipmap-" + density, "ic_launcher_foreground.png")));
    assert.ok(!fs.existsSync(path.join(res, "mipmap-" + density, "ic_launcher_round.png")));
  }
  const keep = fs.readFileSync(path.join(res, "raw/lorefy_keep.xml"), "utf8");
  assert.match(keep, /tools:keep="@xml\/config"/);
});
