---
kind: session
status: partial-verification
date: 2026-12-20
source_commit: c04b4ce7
---
# Android help pages

Help URLs updated for the next Android build. The existing Play binary was not replaced.

config/lorefy-build-public.json and config/lorefy-release.json use https://lorefy-help.m-a-f-sh10.chatgpt.site/privacy/ and https://lorefy-help.m-a-f-sh10.chatgpt.site/support/. Both served HTML with the expected bilingual content on 20 December. Supabase remains on Mumbai.

The Android staging directory ios-web and the local Capacitor assets match the canonical settings. tests/release-legal.test.js checks the staging configuration. Verify the packaged links on the next signed Android build.
