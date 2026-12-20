---
kind: session
status: source-reviewed
date: 2026-12-20
source_commit: 61a8eea7
---
# Android launcher and lint

- Replaced five copies of the square round-icon fallback with one density-independent oval layer list in android/app/src/main/res/mipmap-anydpi/ic_launcher_round.xml. It draws the existing transparent foreground. The two adaptive icons from API 26 are unchanged.
- Removed unused placeholder bitmaps, legacy template drawables, activity_main layout and the duplicated package_name string. The Play ID comes from Gradle. The registered OAuth scheme is unchanged.
- Set the launch vector intrinsic size to 192dp while keeping its 288-unit viewport and the original feather paths. The splash theme still selects this drawable.
- Capacitor Bridge invokes Cordova ConfigXmlParser. Keep the generated XML configuration by resource name in res/raw/lorefy_keep.xml. Do not edit the generated file or disable the lint rule.
- tests/android-manifest.test.js covers launcher fallbacks and the configuration keep rule. Local debug assembly and debug unit tests passed. The debug lint report went from 22 warnings to zero issues. AAPT confirmed that the APK has the configuration, both round variants and the launch vector. Physical launcher appearance is still unverified.

Release lint also reported no issues. All 3983 Node tests passed without skips. No release was signed or submitted.
