---
kind: session
status: partial-verification
date: 2026-12-20
source_commit: 36f78206
---
# iOS simulator diagnostics

[[systems/Native-Release]] · Branch ios/discord-fixes, PR #2, version 41.

- 6918f715 explicitly discards the two Capacitor callback results in UIKit scene methods returning Void. Both launch paths still forward the incoming URL.
- Simulator destination selects the host architecture alongside the UDID. qa/ios-beta-smoke.sh reports Xcode warning/error counts on successful builds and preserves the raw log.
- App does not use AppIntents. Remove LM_SKIP_METADATA_EXTRACTION from both target configurations before adding Siri or Shortcuts support.
- 882adde2 updates the GitHub setup-node action after a DEP0040 warning in run 8. The application toolchain remains Node 22.
- Local checks passed on 6918f715 (3982 tests, including 25 native auth tests), plus Bash syntax, plist, storyboard and asset checks. Workflow YAML parsed after the action update.

The simulator does not certify real Google or Apple login, account deletion, signed-device advertising or store eligibility. The Apple release audit has 10 unresolved evidence checks. No signing, store submission or release was requested.

Run 9 built with zero diagnostics but the first accessibility query timed out and the OCR fallback missed both visible labels. 36f78206 allows more time for the initial XCTest session and checks the three-button layout. Local OCR accepted the new and prior sign-in screenshots and rejected a blank frame and each individually masked provider.

[Run 10](https://github.com/lorefysupport-star/lorefy-/actions/runs/50589484727) passed on 36f78206. Xcode diagnostics 0, no workflow warnings or errors, install and launch passed, Agent Device found both providers without OCR fallback. All 3982 source tests passed again.
