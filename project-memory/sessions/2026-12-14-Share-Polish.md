---
{
  "kind": "session", "status": "local-verified-device-pending", "date": "2026-12-14",
  "source_commit": "2161af12eb46139248366057f1dcaeefda735209", "verified_on": "2026-12-14",
  "related": ["systems/Language-Media", "systems/Reading-Library", "systems/Profiles-Lists"]
}
---
# Share images and recap privacy

On 14 December 2026 the [editor](../../modules/lorefy-share-composer.js) gained a larger preview of the current PNG. Escape returns to editing before closing the dialog. The text layout reports truncation and the renderer checks whether the chosen frame actually painted the caption. Turning off identity or text clears old images immediately. The [sheet](../../styles/lorefy-share-composer.css) and [iOS controls](../../styles/lorefy-ios-controls.css) reserve opposite header cells for close and enlarge.

[Review and ranking frames](../../modules/lorefy-share-frames.js) reserve space for the reader below tags and use dark numerals on medals. Chart inputs retain zeros and omit trailing null dates. The [recap picker](../../modules/lorefy-growth-features.js) and [actions](../../styles/lorefy-reading-recap.css) keep quick sharing available while monthly and yearly editing starts at the selected design. Quick recap images observe the same account identity setting as their previews. Community author attribution remains separate.

## Evidence

- The Node suite passed 3,913 tests including [frame tests](../../tests/share-frames.test.js). The cache is lorefy-v770-share-02. Both web asset mirrors were synchronized.
- [Browser exports](../../qa/share-print-matrix-browser.cjs) covered 132 combinations, four edge cases and 135 frame pages per language. A demo account changed identity visibility, opened each period, checked rendered text and captured the share file without sending it.
- [Editor tests](../../qa/share-image-browser.cjs) exercised 320, 375, 390 and 844 pixel widths, file parity, keyboard dismissal and preview sizing. The review text warning uses actual line fit. Very long copy may still require manual shortening.
- Physical iOS and Android share targets, real social apps and network media remain pending. No release or production write.

[[systems/Language-Media]] · [[systems/Reading-Library]] · [[10-Open-Questions]] · [[13-Project-Story]] · [[14-Feature-Coverage]] · [[00-Home]]
