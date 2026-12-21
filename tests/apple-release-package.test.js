const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const test = require("node:test");
const vm = require("node:vm");
const plist = require("plist");

const root = path.resolve(__dirname, "..");
const read = (relativePath) => fs.readFileSync(path.join(root, relativePath), "utf8");
const exists = (relativePath) => fs.existsSync(path.join(root, relativePath));

test("the iOS WebView keeps Lorefy's launch color before its first web paint", () => {
  for (const file of ["capacitor.config.json","ios/App/App/capacitor.config.json"]) {
    assert.equal(JSON.parse(read(file)).ios?.backgroundColor, "#0F0820");
  }
  assert.match(read("index.html"), /\.lf-bootstrap-splash\s*\{[^}]*background:\s*#0F0820/i);
  assert.match(read("ios/App/App/LorefyAuthCrypto.swift"), /webView\?\.isOpaque\s*=\s*false/);
});

const runtimeEntries = [
  "assets/sounds",
  "auth",
  "backend",
  "config",
  "launch",
  "modules",
  "monitoring",
  "styles",
  "uploads",
  "vendor",
  "index.html",
  "manifest.webmanifest",
  "privacy-policy.html",
  "support.html",
  "terms.html",
  "community-guidelines.html",
  "sw.js"
];

function runtimeFiles(entry) {
  const source = path.join(root, entry);
  if (fs.statSync(source).isFile()) return [entry];
  return fs.readdirSync(source, { recursive: true, withFileTypes: true })
    .filter((item) => item.isFile())
    .map((item) => path.join(entry, item.parentPath.slice(source.length + 1), item.name));
}

test("configures a native iOS release shell", () => {
  assert.equal(exists("package.json"), true);
  assert.equal(exists("capacitor.config.json"), true);

  const pkg = JSON.parse(read("package.json"));
  const capacitor = JSON.parse(read("capacitor.config.json"));
  assert.equal(pkg.scripts["ios:prepare"], "node tools/prepare-ios-web.mjs");
  assert.equal(pkg.scripts["ios:sync"], "node tools/patch-apple-sign-in.mjs && node tools/patch-admob-privacy.mjs && npm run ios:prepare && npx cap sync ios && node tools/align-native-capacitor.mjs && node tools/fix-capacitor-spm-paths.mjs");
  assert.equal(pkg.dependencies["@capacitor/core"], "8.4.3");
  assert.equal(pkg.dependencies["@capacitor/app"], "8.1.1");
  assert.equal(pkg.dependencies["@capacitor/browser"], "8.0.4");
  assert.equal(pkg.dependencies["@capacitor-community/apple-sign-in"], "7.1.0");
  assert.equal(pkg.devDependencies["@capacitor/ios"], "8.4.3");
  assert.equal(capacitor.appId, "com.lorefy.app");
  assert.equal(capacitor.webDir, "ios-web");
  const nativePackages = read("ios/App/CapApp-SPM/Package.swift");
  assert.ok(nativePackages.includes('exact: "' + pkg.devDependencies["@capacitor/ios"] + '"'));
  assert.match(nativePackages, /CapacitorApp/);
  assert.match(nativePackages, /CapacitorBrowser/);
  assert.match(nativePackages, /AppleSignIn/);
  const index = read("index.html");
  assert.ok(index.indexOf("config/lorefy-runtime.js") < index.indexOf("config/lorefy-config.js"));
});

test("builds TestFlight from the complete Capacitor app instead of the Expo demo", () => {
  assert.equal(exists("app.json"), true);
  assert.equal(exists("eas.json"), true);
  assert.equal(exists("ios/App/App.xcodeproj/xcshareddata/xcschemes/App.xcscheme"), true);
  assert.equal(exists("ios/Lorefy.xcworkspace/contents.xcworkspacedata"), true);
  assert.equal(exists("ios/Lorefy.xcworkspace/xcshareddata/xcschemes/App.xcscheme"), true);
  assert.equal(exists("ios/Lorefy.xcodeproj/xcshareddata/xcschemes/App.xcscheme"), true);
  assert.equal(exists("ios/Podfile"), true);
  assert.match(read("ios/Podfile"), /integrate_targets\s*=>\s*false/);
  assert.match(read("ios/Podfile"), /App\/App\.xcodeproj/);

  const app = JSON.parse(read("app.json")).expo;
  const eas = JSON.parse(read("eas.json"));
  const pkg = JSON.parse(read("package.json"));
  assert.equal(app.owner, "lorefy");
  assert.equal(app.extra.eas.projectId, "8438f5d2-3734-4ef7-8925-c8ffeb5a0cd5");
  assert.equal(app.extra.lorefy.releaseMode, "production");
  assert.equal(app.extra.lorefy.guestMode, false);
  assert.ok(!("premiumUnlocked" in app.extra.lorefy));
  assert.equal(app.extra.lorefy.appleSignInEnabled, true);
  assert.equal(app.ios.bundleIdentifier, "com.lorefy.app");
  const nativeBuildNumbers = [
    ...read("ios/App/App.xcodeproj/project.pbxproj").matchAll(/CURRENT_PROJECT_VERSION = (\d+);/g),
  ].map((match) => match[1]);
  assert.ok(nativeBuildNumbers.length > 0);
  assert.deepEqual([...new Set(nativeBuildNumbers)], [app.ios.buildNumber]);
  assert.equal(eas.cli.appVersionSource, "local");
  assert.equal(eas.build.production.ios.image, "latest");
  assert.equal(eas.build.production.ios.scheme, "App");
  assert.equal(eas.build.production.distribution, "store");
  assert.equal(eas.build.internal.extends, "production");
  assert.equal(eas.build.internal.distribution, "internal");
  assert.equal(eas.submit.internal, undefined);
  assert.match(eas.build.production.node, /^22\./);
  assert.equal(pkg.scripts["eas-build-post-install"], "npm run ios:sync");

  const dataParts = fs.readdirSync(path.join(root, "ios-web", "uploads"))
    .filter((name) => /^lorefy-data-part\d+\.js$/.test(name));
  const modules = fs.readdirSync(path.join(root, "ios-web", "modules"))
    .filter((name) => name.endsWith(".js"));
  const sourceDataParts = fs.readdirSync(path.join(root,'uploads'))
    .filter(name=>/^lorefy-data-part\d+\.js$/.test(name));
  assert.ok(sourceDataParts.length>=17);
  assert.deepEqual(dataParts.sort(),sourceDataParts.sort());
  assert.ok(modules.length >= 17);
  assert.match(read("ios-web/index.html"), /lorefy-character-system\.js/);
  assert.match(read("ios-web/index.html"), /lorefy-share-studio\.js/);
  assert.match(read("ios-web/index.html"), /lorefy-user-discovery\.js/);
});

test("native iPad orientations support multitasking while iPhone stays portrait", () => {
  const info = plist.parse(read("ios/App/App/Info.plist"));
  assert.deepEqual(info.UISupportedInterfaceOrientations, ["UIInterfaceOrientationPortrait"]);
  assert.deepEqual(info["UISupportedInterfaceOrientations~ipad"], [
    "UIInterfaceOrientationPortrait",
    "UIInterfaceOrientationPortraitUpsideDown",
    "UIInterfaceOrientationLandscapeLeft",
    "UIInterfaceOrientationLandscapeRight"
  ]);
});

test("Expo iPad configuration matches the native device support", () => {
  const app = JSON.parse(read("app.json")).expo;
  const info = plist.parse(read("ios/App/App/Info.plist"));
  const families = [...read("ios/App/App.xcodeproj/project.pbxproj")
    .matchAll(/TARGETED_DEVICE_FAMILY = "([\d,]+)";/g)];
  assert.ok(families.length > 0);
  assert.ok(families.every((match) => match[1] === "1,2"));
  assert.equal(app.ios.supportsTablet, true);
  assert.deepEqual(app.ios.infoPlist["UISupportedInterfaceOrientations~ipad"],
    info["UISupportedInterfaceOrientations~ipad"]);
});

test("keeps every shipped web asset synchronized with the Xcode bundle", async t => {
  const { packNativeCatalog } = await import("../tools/pack-native-catalog.mjs");
  const staged = fs.mkdtempSync(path.join(require("node:os").tmpdir(), "lorefy-native-"));
  t.after(() => fs.rmSync(staged, { recursive: true, force: true }));
  fs.mkdirSync(path.join(staged, "uploads", "catalog-runtime"), { recursive: true });
  packNativeCatalog(path.join(root, "uploads"), path.join(staged, "uploads"));
  const excluded = new Set([
    path.normalize("config/lorefy-release.json"),
    path.normalize("config/lorefy-runtime.js"),
    path.normalize("uploads/lorefy-ar-enrichment.js"),
    path.normalize("uploads/lorefy-chapter-overrides.js"),
    path.normalize("vendor/lucide.js")
  ]);
  const files = runtimeEntries.flatMap(runtimeFiles)
    .map((file) => path.normalize(file))
    .filter((file) => !excluded.has(file));

  for (const relativePath of files) {
    const inputOnly = relativePath.startsWith(path.join("uploads", "catalog-sources") + path.sep);
    const generated = path.join(staged, relativePath);
    const source = fs.readFileSync(fs.existsSync(generated) ? generated : path.join(root, relativePath));
    for (const bundleRoot of ["ios-web", path.join("ios", "App", "App", "public")]) {
      const bundledPath = path.join(root, bundleRoot, relativePath);
      if (inputOnly) {
        assert.equal(fs.existsSync(bundledPath), false, `${bundleRoot} includes a source log: ${relativePath}`);
        continue;
      }
      assert.equal(fs.existsSync(bundledPath), true, `${bundleRoot} is missing ${relativePath}`);
      // Git may normalize the embedded decoder's line endings on checkout.
      const bytes = fs.readFileSync(bundledPath);
      const same = fs.existsSync(generated) && relativePath.endsWith(".js")
        ? source.toString().replace(/\r\n/g, "\n") === bytes.toString().replace(/\r\n/g, "\n")
        : source.equals(bytes);
      assert.equal(same, true, `${bundleRoot} is stale for ${relativePath}`);
    }
  }
});

test("prepares a native runtime config without exposing server secrets", async () => {
  const prepare = read("tools/prepare-ios-web.mjs");
  const start = prepare.indexOf("// Only browser-safe configuration is emitted");
  const end = prepare.indexOf('await writeFile(path.join(output, "config", "lorefy-runtime.js")', start);
  assert.ok(start >= 0 && end > start, "runtime projection must remain a bounded, write-free section");
  const app = JSON.parse(read("app.json")).expo;
  const release = { ...JSON.parse(read("config/lorefy-build-public.json")), serviceRoleKey:"TEST_SERVER_SECRET_DO_NOT_SHIP" };
  const runtime = await vm.runInNewContext("(async () => {" + prepare.slice(start, end) + ";return runtimeScript;})()", {
    release, nativeRelease:app.extra.lorefy, nativeBuildNumber:String(app.ios.buildNumber), nativeVersion:String(app.version),
    root, path, readFile:async filename => {
      assert.equal(filename, path.join(root, "config", "lorefy-runtime.js"));
      return read("config/lorefy-runtime.js");
    }
  });
  assert.match(runtime, /LOREFY_SUPABASE/);
  assert.match(runtime, /https:\/\/tutbvvpklyqtykqoacbz\.supabase\.co/);
  assert.match(runtime, /sb_publishable_/);
  assert.match(runtime, /"betaGuestMode":false/);
  assert.doesNotMatch(runtime, /betaPremiumUnlocked/);
  assert.match(runtime, /"nativeAppleSignInEnabled":true/);
  assert.match(runtime, new RegExp(`"buildNumber":"${JSON.parse(read("app.json")).expo.ios.buildNumber}"`));
  assert.match(runtime, /window\.LOREFY_BUILD_NUMBER = window\.LOREFY_RELEASE\.buildNumber/);
  assert.doesNotMatch(runtime, /SERVICE_ROLE/);
  assert.doesNotMatch(runtime, /TEST_SERVER_SECRET_DO_NOT_SHIP/);
});

test("EAS receives the browser-safe auth configuration without the editable release file", () => {
  assert.equal(exists("config/lorefy-build-public.json"), true);
  assert.doesNotMatch(read(".easignore"), /^config\/lorefy-build-public\.json$/m);
  assert.match(read(".easignore"), /^config\/lorefy-release\.json$/m);
});

test("uses the configured public API instead of a localhost-relative catalog path in native release", () => {
  const config = read("config/lorefy-config.js");
  assert.match(config, /LOREFY_RELEASE\.apiUrl/);
  assert.match(config, /lorefyCatalogProxyBase/);
});

test("includes Apple privacy, deletion, and review artifacts", () => {
  [
    "apple/PrivacyInfo.xcprivacy",
    "supabase/functions/delete-account/index.ts",
    "docs/app-store-submission.md",
    "docs/app-store-metadata.md",
    "config/lorefy-release.example.json",
    "tools/apple-release-audit.mjs",
    "tools/prepare-ios-web.mjs"
  ].forEach((relativePath) => assert.equal(exists(relativePath), true, relativePath));

  const manifest = read("apple/PrivacyInfo.xcprivacy");
  assert.equal(read("ios/App/App/PrivacyInfo.xcprivacy"), manifest);
  assert.match(manifest, /NSPrivacyTracking/);
  assert.match(manifest, /NSPrivacyCollectedDataTypeProductInteraction/);
  assert.match(manifest, /NSPrivacyCollectedDataTypePurchaseHistory/);
  assert.match(read("supabase/functions/delete-account/index.ts"), /auth\.admin\.deleteUser/);
});

test("wires Apple privacy and mandatory Sign in with Apple", () => {
  assert.equal(exists("ios/App/App/PrivacyInfo.xcprivacy"), true);
  assert.equal(exists("ios/App/App/App.entitlements"), true);
  assert.match(read("ios/App/App/App.entitlements"), /com\.apple\.developer\.applesignin/);
  assert.match(read("ios/App/App/App.entitlements"), /<string>Default<\/string>/);

  const project = read("ios/App/App.xcodeproj/project.pbxproj");
  assert.match(project, /PrivacyInfo\.xcprivacy in Resources/);
  assert.match(project, /CODE_SIGN_ENTITLEMENTS = App\/App\.entitlements/);
  assert.match(read("ios/App/App/Info.plist"), /com\.lorefy\.app/);
});

test("handles native Google OAuth through an app callback instead of localhost", () => {
  const bridge = read("backend/lorefy-ios-oauth.js");
  assert.match(bridge, /com\.lorefy\.app:\/\/auth\/callback/);
  assert.match(bridge, /skipBrowserRedirect/);
  assert.match(bridge, /exchangeCodeForSession/);
  assert.match(bridge, /plugins\.Browser/);
});

test("routes the Apple button through the native Apple credential bridge", () => {
  const bridge = read("backend/lorefy-ios-bridge.js");
  assert.match(bridge, /BE\.signInWithOAuth\s*=/);
  assert.match(bridge, /toLowerCase\(\) !== "apple"/);
  assert.match(bridge, /signInWithIdToken/);
  assert.match(bridge, /crypto\.subtle\.digest\("SHA-256"/);
  assert.match(bridge, /nonce:\s*hashedNonce/);
  assert.match(bridge, /nonce:\s*rawNonce/);
  assert.doesNotMatch(bridge, /Apple callback state mismatch/);
});

test("native auth bridges replace provider internals with user-safe Arabic errors", () => {
  const appleBridge = read("backend/lorefy-ios-bridge.js");
  const googleBridge = read("backend/lorefy-ios-oauth.js");
  assert.match(appleBridge, /function publicAuthError/);
  assert.match(appleBridge, /تعذر تسجيل الدخول بواسطة Apple/);
  assert.match(appleBridge, /throw publicAuthError\(e\)/);
  assert.match(googleBridge, /function publicAuthError/);
  assert.match(googleBridge, /تعذر تسجيل الدخول بواسطة Google/);
  assert.match(googleBridge, /current\.reject\(publicAuthError\(error\)\)/);
});

test("iOS release and bundled configs point to the published bilingual help pages", () => {
  for (const file of ["config/lorefy-release.json", "config/lorefy-build-public.json",
    "ios-web/config/lorefy-build-public.json", "ios/App/App/public/config/lorefy-build-public.json"]) {
    const config = JSON.parse(read(file));
    assert.equal(config.privacyPolicyUrl, new URL("/privacy/", config.appUrl).href, file);
    assert.equal(config.supportUrl, new URL("/support/", config.appUrl).href, file);
  }
});

test("reports only the remaining App Store release blockers", () => {
  const output = execFileSync(process.execPath, ["tools/apple-release-audit.mjs", "--json"], {
    cwd: root,
    encoding: "utf8"
  });
  const report = JSON.parse(output);

  const review = JSON.parse(read("config/lorefy-release.json")).appReview;
  assert.equal(report.ready, report.blockers.length === 0);
  for (const [field,id] of Object.entries({
    publicEmailSignupBlocked:"email-registration", existingAccountTested:"reviewer-login",
    reviewNotesProvidedInAppStoreConnect:"review-access", advertisingReviewed:"advertising",
    storeListingVerified:"store-listing", livePolicyVerified:"live-policy",
    privacyNutritionLabelVerified:"privacy-nutrition-label", contentRightsVerified:"content-rights"
  })) assert.equal(report.blockers.some(item => item.id === id), !review[field], id);
  if (!review.signedDeviceVerified || review.verifiedBuildNumber !== JSON.parse(read("app.json")).expo.ios.buildNumber)
    assert.ok(report.blockers.some(item => item.id === "signed-device"));
  assert.ok(!report.blockers.some(item => item.id === "production-mode"));
  assert.equal(report.sourceChecks.nativeShell, true);
  assert.ok(!report.blockers.some((blocker) => blocker.id === "production-app-url"));
  assert.ok(!report.blockers.some((blocker) => blocker.id === "privacy-policy-url"));
  assert.ok(!report.blockers.some((blocker) => blocker.id === "support-url"));
  assert.ok(!report.blockers.some((blocker) => blocker.id === "supabase-production"));
  assert.ok(!report.blockers.some((blocker) => blocker.id === "apple-sign-in"));
});
