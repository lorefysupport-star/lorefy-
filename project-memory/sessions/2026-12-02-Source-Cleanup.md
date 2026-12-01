---
kind: session
status: source-checkpoint
date: 2026-12-02
---
# Source Checkpoint and Cleanup

## What changed

- This checkpoint brings together the recent Apple-style profile, library,
  discovery, work and review changes, the Home timeline, six image export
  templates, and local image upload budgets.
- Syntax-tree reference checks covered 95 canonical application JavaScript
  files. Removed 37 confirmed unused declarations from native routing,
  catalog and character lookup, the community and review UI, share helpers,
  frame rendering and the main application. The active implementations and
  compatibility paths were preserved.
- The runtime entry and service worker use fresh versions for changed scripts.
  The two iOS web copies were synchronized from the changed canonical files.
- README now leads with the current product, local demo, verification and
  maintained source map. Browser checks accept a standard Playwright module
  or an explicit module path.

## Verification and boundaries

- Application source: `780a8cc`. All 3,645 Node tests passed with no failures.
- Playwright passed Home timeline (three viewports/themes), profile/cover/review
  image picks, and the six-template export flow (four viewports, Arabic and
  English). Auth, storage and upload verification use isolated fixtures.
- All 75 changed runtime assets matched both generated iOS web copies.
  The staged text and paths were checked before committing.
- Bulk catalogs, frozen Build 34 archives, account data and Obsidian device
  settings were not pruned. No native build, TestFlight submission or live
  Supabase changes are part of this source checkpoint.

[[00-Home]] | [[05-Verification]] | [[13-Project-Story]] |
[[14-Feature-Coverage]] | [[systems/Language-Media]]
