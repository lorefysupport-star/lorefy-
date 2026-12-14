---
{
  "kind": "session", "status": "local-verified-device-pending", "date": "2026-12-14",
  "source_commit": "2161af12eb46139248366057f1dcaeefda735209", "verified_on": "2026-12-14",
  "related": ["systems/Reading-Library", "systems/Profiles-Lists", "systems/Explore-Works", "systems/Appearance-Bundles", "systems/Community-Notifications", "systems/Language-Media"]
}
---
# Lorefy interface audit

The owner requested a complete in-app review, direct repairs and consistent behavior across sections. The baseline is the working tree of `merge/gemini-ui`. Earlier store, sound, migration and export work was already present.

## Work completed

- Entry, authentication, preferences, language direction, keyboard navigation and stacked dialogs share the same reading order. Narrow layouts leave room for option labels, checkmarks and the final action.
- Home, Explore, search, works and authors keep titles and actions usable on smaller screens. The [media control](../../modules/lorefy-cover-media.js) retries both the cover and the backdrop within the same featured work. A failed background on its own retains its retry action.
- [Expanded catalogs](../../modules/lorefy-api-catalog.js) share an in-flight local request, use the configured paginated route when available and retry the canonical shard on the next load. Failed responses no longer poison the next attempt or form a path from an Arabic display label. The [weekly updater](../../modules/lorefy-catalog-updater.js) coalesces concurrent scheduled checks and applies its refresh interval only after success.
- [Community](../../modules/lorefy-community.js) wraps long mixed-language posts. Unfinished polls and thread text survive the draft path. Incomplete polls cannot be submitted.
- [Library](../../modules/lorefy-library-view.js) retains the centered book in Flow after rotation in either direction. Book status accepts Arabic and Persian digits. [Chapter detail](../../modules/lorefy-chapter-detail.js) keeps real metadata, compacts unillustrated rows and protects edits from late results. Moving between the rating, note and Save no longer starts smooth scrolling under the user's finger. A focused WebKit check saved all eight rapid entries with subpixel motion.
- [Portrait](../../styles/lorefy-portrait.css) keeps long names and handles readable, sizes favorites and separates Back from Try on. The controls remain reachable during scroll on decorated profiles. The store limits the preview effect to the banner.
- [Share images](../../modules/lorefy-share-composer.js) use a distinct range area on multipage frames. The print tests count and locate the ranges on all three pages in both languages.
- Updated the shell and service worker references for 44 changed runtime assets. Verified 92 byte-for-byte comparisons including the entry page and service worker. Mirrored the changed web files into `ios-web` and `ios/App/App/public`. No native build, deployment, account mutation or live store action was performed.

## Verified results

All commands below ran from the repository root. The evidence directory was the local workspace's `../../work`. Reports and screenshots stay outside the source tree. The browser scripts used an external Playwright module and isolated contexts.

- `node --test --test-concurrency=4 --test-reporter=tap tests/*.test.js` exited 0. The local `dec14.tap` recorded 3,911 passes and zero failures, skipped or cancelled tests.
- `node qa/interface-audit-browser.cjs` and `node qa/interface-audit-browser.cjs --webkit` exited 0 on Chromium and WebKit for Windows. The [runner](../../qa/interface-audit-browser.cjs) starts a local server with synthetic media and guest data. See `browser-qa/interface-chrome.log` and `browser-qa/interface-webkit.log`. It exercises local shard fallback and recovery, reconnecting after a simulated outage, the 320 × 568 spotlight, inbox, drafts, rotation, editing, chapter rating and undo, appearance persistence, public profile actions and the store.
- `node qa/library-workbench-preview.cjs` produced the local tester page. The other 21 `qa/*-browser.cjs` scripts each completed successfully in Chromium. Evidence is in the corresponding `browser-qa/<name>.log` files. The profile display script covered 600 cases in its selected layout subset. The share matrix rendered 132 regular combinations, 4 edge cases and 135 framed list pages per language. The reading audit previewed, applied and removed 14 packs per language in demo mode.
- The separate browser sweep recorded 41 states per language in `output/playwright/audit14/cleanar` and `output/playwright/audit14/finishen`. It counted 2,598 control appearances across the screenshots. No uncaught errors, horizontal document overflow or axe violations were reported in this sample. The local mobile Lighthouse navigation audit of Home passed 53 checks. This is a sampled accessibility check and excludes a performance score.
- An intermittent upstream image failure appeared during an earlier sweep and cleared on retry. Deliberate offline cases additionally verified that a single action restores both images. The offline test does not imply continuous remote media availability.

## Open issues and next action

Use the actual target devices for safe areas, native keyboard and sharing, VoiceOver, push delivery and sign-in. Real account deletion, payments and provider authentication were excluded. No release approval or backend verification is implied. A screenshot alone does not verify a whole route.

## Durable notes updated

[[10-Open-Questions]] · [[12-Device-Repairs]] · [[13-Project-Story]] · [[14-Feature-Coverage]] · [[systems/App-Boot]] · [[systems/Explore-Works]] · [[systems/Reading-Library]] · [[systems/Community-Notifications]] · [[systems/Profiles-Lists]] · [[systems/Appearance-Bundles]] · [[systems/Language-Media]] · [[systems/Catalog-Search]]

[[00-Home]] · [[03-Working-Agreement]] · [[playbooks/Memory-Maintenance]]
