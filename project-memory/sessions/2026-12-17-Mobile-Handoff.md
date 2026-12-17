---
kind: session
status: source-reviewed
date: 2026-12-17
source_commit: 585dd89b
---
# Mobile 41 · android/start

Use android/start for com.lorefy.reader 41. The closed-test page supersedes the original internal-only plan. Confirm current Play eligibility and real-device login separately.

See [the two-branch handoff](../../CLAUDE-HANDOFF.md) and [[sessions/2026-12-15-Android-Beta-40]]. Use the correct branch before regenerating assets. Common code ends at 70b7319c. The Auth migration and tests/auth-registration-hook.test.js are shared. Local PGlite covered provider checks and execution privileges. No live changes.

Clean Git export with npm ci and android:sync passed 3958 Node tests. qa/mobile-signin-browser.cjs exercised Arabic and English on Chromium with mocked native sheets, cancel, retry, and the existing-account form. No live credential exchange.

A clean JDK 21 Gradle debug build and lint completed with 0 errors and 22 warnings. The APK contained the expected 1067 public web assets. No new release signing or upload. See [closed testing](../../docs/ANDROID-PLAY-CLOSED-TEST.md).

[[10-Open-Questions]] · [[13-Project-Story]] · [[14-Feature-Coverage]] · [[systems/Native-Release]]

After the portability fix, 3959 tests passed with no skips. The handoff index normalizes CRLF and LF and includes the Android manifest, Gradle settings and Claude guide. Keep generated indexes in a separate memory-only commit.
