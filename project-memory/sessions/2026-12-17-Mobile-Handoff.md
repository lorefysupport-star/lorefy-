---
kind: session
status: source-reviewed
date: 2026-12-17
source_commit: 334a795c
---
# Mobile 41 · main

iOS 41 production-mode source on main. The strict Apple gate still reports 11 open checks, including revocation, content permissions, live policies and device evidence.

See [the two-branch handoff](../../CLAUDE-HANDOFF.md) and [[sessions/2026-12-15-Apple-Store-41]]. Use the correct branch before regenerating assets. Common code ends at 70b7319c. The Auth migration and tests/auth-registration-hook.test.js are shared. Local PGlite covered provider checks and execution privileges. No live changes.

Clean Git export with npm ci and ios:sync passed 3957 Node tests. qa/mobile-signin-browser.cjs exercised Arabic and English on WebKit with mocked native sheets, cancel, retry, and the existing-account form. No live credential exchange.

The 1066 iOS public files matched a fresh sync after normalizing text line endings. Sample phone and tablet viewports covered the deletion notice, invalid sign-in, navigation and support pages. The last signed build inspected previously was 40. See [Apple checks](../../docs/APPLE_RELEASE_CHECKS.md).

[[10-Open-Questions]] · [[13-Project-Story]] · [[14-Feature-Coverage]] · [[systems/Native-Release]]

After the portability fix, 3958 tests passed with no skips. The handoff index normalizes CRLF and LF and includes the Android manifest, Gradle settings and Claude guide. Keep generated indexes in a separate memory-only commit.
