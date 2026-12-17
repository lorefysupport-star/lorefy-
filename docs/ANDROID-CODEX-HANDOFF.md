# Lorefy Android handoff from Codex to Claude

> Read [the 17 December handoff](../CLAUDE-HANDOFF.md) first. The version, Android package, tests and release status below describe the earlier scaffold.

**2026-12-11**. Continue on `android/start` in `lorefysupport-star/lorefy-`. The Android branch started at `b0cd840` on `ui/apple-foundation`. On the owner’s PC the checkout is `C:\Users\PCD\lorefy-android`.

Read [the original handoff](../ANDROID-HANDOFF.md), [AGENTS.md](../AGENTS.md), [the project map](../PROJECT_MAP.md), and [the project history](../project-memory/13-Project-Story.md). Reply to the owner in simple Arabic, one step at a time. Get a new yes before future commits or pushes. Keep Android work on `android/start`. The owner handles account creation, payments, terms, credentials, and verification codes. The current go-ahead covers this GitHub handoff. Get explicit approval for store uploads, new release signing, and any production-side change.

## Implemented on Android

| Area | What changed and what was verified |
| --- | --- |
| Scaffold | Added the Capacitor 8.4.3 Android project and Gradle wrapper. The application ID is `com.lorefy.app`, min SDK 24, target SDK 36, version code 1, and version name 1.0. `npm run android:sync` prepares `ios-web/` and syncs Android. Arabic RTL and English LTR plus light and dark were checked. |
| Links and Google sign-in | Android uses `https://localhost` and accepts the existing `com.lorefy.app://` and `lorefy://` links. The native runtime consumes the startup link once and handles later links separately. The real Google return to the signed-in app was verified on the emulator. Browser and iOS Apple behavior were retained, and Android hides Apple and omits its plugin. The secure WebView supports the existing SHA-256 code path for PKCE. |
| Covers | Android's WebView origin had been routed to the browser development media proxy, which returned HTML. Covers now use the configured public media gateway, with the original HTTPS source as fallback when needed. The signed-in Android Home decoded 29 gateway images in the cover check. |
| Closed-test features | Android omits paid store purchases, push delivery, and AdMob. The shop keeps free and Ink options and recognizes existing Apple entitlements. The Ink price control and in-app notifications were verified on the emulator. A real Ink purchase was not performed in the audit. |
| Native interaction | Android Back dismisses the visible sheet or search before navigating, returns from work details to the previous tab, and backgrounds the app from Home. Native system bars follow the current theme. Work-detail header controls meet the Android 48 × 48 touch target. The Android native splash now uses the mint Lorefy feather and the same dark background as the WebView. |
| Local tooling | The Android checkout uses RTK, Graphify, UI UX Pro Max, and Ponytail as described in [AGENTS.md](../AGENTS.md). Graphify output is generated locally. |

The implementation chronology and earlier verification are in [the Android session notes](../project-memory/sessions/2026-12-05-Audit-Privacy-Fixes.md#android-scaffold-2026-12-08).

## Build and verify locally

Use Node.js 22 or newer, JDK 21 with the current Gradle wrapper, and the Android SDK platform for API 36. Android Studio's Java 25 did not run this Gradle version on the owner's PC.

```powershell
npm.cmd ci --ignore-scripts
npm.cmd run android:sync
Set-Location android
.\gradlew.bat :app:assembleDebug
```

Use `android:sync` after source changes to rebuild the copied Android assets. Edit the shared JavaScript, CSS, and entry HTML at the repository root. Use the existing preparation scripts for derived copies. Update both entry asset versions and the service worker cache keys when needed.

The latest local debug build was installed on an Android 17 / API 37 emulator. On 11 December the debug build check passed and **3,862 of 3,864 tests passed**, matching the 8 December audit. One failure reports missing assets in the checked-in Xcode bundle, beginning with `launch/share/ink.webp`. The other is a Windows CRLF-sensitive assertion in `tests/work-dislike.test.js`. The expected SQL guard is present when line endings are normalized. Neither check confirms the behavior of the currently installed TestFlight build.

### Emulator responsiveness

On 9 December an Android input timeout occurred on the notifications screen. The trace had the app waiting in the WebView rendering path while the emulator used SwiftShader. The local virtual device now uses the NVIDIA host GPU and renders at 864 × 1920 with density 336. The original 1080 × 2400 and density 420 are proportional, so logical layout size is preserved. In the same five notification/filter cycles, late frames dropped from 93.33% to 9.84%. No new input timeout appeared in that test or the follow-up navigation checks. This change was to the local emulator setup. Check a physical Android device separately.

## Open work

1. **Review physical Android behavior.** Check Google login and return, image picker and camera permissions, OS-level sharing, TalkBack, and navigation on another device or Android version. Use test data for write flows and verify Ink purchases when it is safe to persist them.
2. **Finish the closed-test checklist.** See [Arabic and English listing, Data safety, and Play steps](ANDROID-PLAY-CLOSED-TEST.md). The owner deferred the Google Play developer registration fee. Registration, Play App Signing, and Closed testing still need to be completed. An older signed AAB was verified locally before the last UI improvements. Build a fresh signed AAB only when the owner authorizes signing. The upload keystore is outside the checkout and the owner enters all passwords. Android binaries and local signing files stay outside Git.
3. **Wait before inviting testers.** The owner has not confirmed the [Mumbai cut-over](region-move-mumbai.md). The planned reload can erase earlier tester writes. Keep invites on hold until the owner confirms the server move is complete, and get a clear yes before uploading anything.
4. **Resolve public links before Play review.** The public privacy and support endpoints returned raw HTML served as plain text in the 8 December audit. The support copy described in-app deletion and pointed to general support. Give users an explicit outside-app deletion request path. `lorefy.app` and `www.lorefy.app` did not resolve in that audit. The separate help site opened. Recheck live results before calling these fixed.
5. **Keep iOS fixes separate.** The Windows audit found 10 missing JavaScript or CSS assets requested by the local Xcode bundle, plus three share-template backgrounds. The Community switch failed to appear when previewing that bundle. Web Apple OAuth failed at the provider setup, while the native iOS flow remains a separate device check. The Apple preflight still required privacy disclosures and content-rights review. Keep the current Android handoff separate from TestFlight or production changes.
6. **Future Android services.** Google Play Billing, Firebase Cloud Messaging, and Android AdMob are later integration work. Follow the owner approval rules before opening service accounts, changing server code, or deploying.
