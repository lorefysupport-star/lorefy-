---
kind: session
date: 2026-12-14
status: source-reviewed
source_commit: e38d29fc
---
# Reader onboarding

The [auth gate](../../auth/lorefy-auth.js) previews the name and handle. The three questions retain the existing minimums of one format, three genres and three works, with up to six works. The suggestions use selected genres within formats, including the Manhua catalog alias. Searching opens the entire catalog. See [[systems/Accounts-Sync]] and [[14-Feature-Coverage]].

The [registration browser checks](../../qa/signup-browser.cjs) exercised four mobile viewport sizes with isolated local sessions, including draft recovery and rejection of another reader’s draft. Requests to external services were blocked. The [auth stylesheet](../../styles/lorefy-auth-flow.css) retains the existing night illustration and wordmarks. Source and web mirrors match. Native providers and physical device behavior remain open in [[10-Open-Questions]].
