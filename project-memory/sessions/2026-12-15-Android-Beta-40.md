# 15 December 2026 · Android beta 40

On android/start from 4e296664. Android 1.0.0 (40), SDK 24–36. Adaptive feather, versioned launch navigation-bar theme, explicit backup exclusions, and Android share files staged in cache. Closing the chooser returns an aborted share. Explicit save retains Documents. Shared web entry points and cache revisions aligned. The Arabic enrichment manifest is LF on Windows.

Gradle debug, release, bundle, release lint and release unit tests completed. 3,954 source tests passed. Lint showed 0 errors, 23 warnings. Bundletool validated the unsigned package. Existing signed-in test session survived an emulator update. Checked home, community, library, details, chooser/cancel, back, explore, profile and notifications. No outbound share. Verify fresh Google OAuth on a physical device, production signing and Play access separately. No release signing completed or upload at this checkpoint.

[[10-Open-Questions]] · [[13-Project-Story]] · [[14-Feature-Coverage]] · [[00-Home]]

## Google Play checkpoint

The owner created the Lorefy draft. Android uses com.lorefy.reader, distinct from the original Android test package. The iOS identifier and existing OAuth callback remain unchanged. The Capacitor copy hook aligns Android assets. On the emulator the new package completed Google sign-in, retained the session across restart and displayed synced progress. A CSS regression exposed Next chapter 0 on completed works. The hidden controls now stay hidden at 384/384 after a fresh debug install/update. 3,955 tests passed.

The owner created a new local upload key. Signed APK and AAB for 1.0.0 (40) passed certificate comparison, apksigner, zipalign, jarsigner, bundletool and source asset checks. Self-signed upload certificate, no timestamp. Owner authorized internal distribution only. Play Console confirmed active release 40 (1.0.0) for the one-account owner list. The opt-in page was verified for the correct account. Owner acceptance and physical sign-in remain unverified. No closed or production release. Play noted missing deobfuscation and native symbol files.

17 December 2026 · [[sessions/2026-12-17-Mobile-Handoff]] · Use android/start for com.lorefy.reader 41. The closed-test page supersedes the original internal-only plan. Confirm current Play eligibility and real-device login separately.
