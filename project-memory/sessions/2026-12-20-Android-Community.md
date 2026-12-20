---
kind: session
status: source-reviewed
date: 2026-12-20
source_commit: 75b5bf46
---
# Android community safety

Ported the iOS post and reply safety actions to android/start in modules/lorefy-community.js and modules/lorefy-product-tools.js. Reports use the existing profile endpoint and put the community_posts ID before reader-entered text. The service groups repeated reports by profile and reason for one hour. See docs/UGC_MODERATION_RUNBOOK.md and tests/report-studio.test.js.

After Capacitor sync, all 3982 source tests passed. In local Chrome using the Android packaged web assets, exercised the feed and thread sheets in Arabic and English at 375 and 430 pixels. The check waits for the visibility update after mute or block. No production report was sent. A physical device and a dedicated moderation test account are still needed to confirm live handling. No store upload or release signing.
