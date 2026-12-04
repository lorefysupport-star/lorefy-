---
kind: session
status: source-checkpoint
date: 2026-12-04
---
# Profile Style Bodies

The owner asked to develop every part of the profile page in every layout and style.
An audit of all six styles (normal, Panoramic, reader, card, cinema, minimal) in Arabic
light and English dark showed that only the header changed between styles: everything
below the tabs was identical. All changes live in the `Body (2026-12-04)` block of
[profile styles](../../styles/lorefy-profile-styles.css) (`@layer lorefy-screens`,
`!important`), so no markup or data changed. Owner page only; the visitor page
(`.lf-reader-*` markup) is unchanged.

## Shared fixes (all styles)

- Default favorites show the work title under each cover (`::after` with
  `attr(data-work-title)`), as the reader style already did. The card was locked to
  `aspect-ratio: 2/3` at the cover's height, so the card now uses `height:auto;
  aspect-ratio:auto`, and a missing cover keeps its filled tile on the cover only.
- Reader: the "Edit" beside Favorite characters was heading-sized (a
  `.lf-profile-top-characters-head>span` rule in profile-refined); it now matches the
  Favorites "Edit". A failed cover's retry in Currently reading sits on the 52px cover,
  not on the title, and the "No cover" words are hidden there (icon only).
- Reading-status pills fade at the trailing edge (mirrored in RTL) to show they scroll.

## Per style

- Panoramic and cinema: favorites and Recent activity become horizontal rails of larger
  posters (`--pf-poster`). Rails start at the edge: `justify-content:start` (it was
  centered, which hid the start) and `scroll-padding-inline` (snap hid the padding).
  Cinema adds rounded shadowed posters and larger section titles.
- Card: sections become rounded groups; the Favorites header (inside the identity block)
  and its grid join into one group. `width:auto` keeps groups inside the screen.
- Minimal: journey and checklist lose their surfaces; sections are separated by
  hairlines; covers lose frames; section titles are body-sized.
- Lists and Activity tabs and the visitor page (follow-up): card turns the owner's
  `.lf-profile-section-panel` and the visitor's `.lf-reader-shelf` sections into the same
  rounded groups; cinema and minimal resize their section titles; minimal separates visitor
  sections with hairlines. Card groups use `isolation: isolate` because the wood shelf board
  is a `z-index:-1` pseudo-element that the group's background otherwise hid.
- Shelf views are excluded with `:not([class*='-view'],.is-favorite-list)`. The List
  view uses `is-favorite-list`, which the first version missed and the display QA caught.

## Evidence and limits

- [Profile layout test](../../tests/profile-layout.test.js) pins the rules; full suite 3748 pass.
- `qa/profile-display-browser.cjs` 600/600 and `qa/profile-folders-browser.cjs` 5/5 pass.
  `qa/profile-apple-controls-browser.cjs` times out on `.lf-profile-favorites` with the old
  stylesheet too, so that failure predates this change.
- Full-page headless captures of all six styles, Arabic light and English dark, 390px.
- Lists, Activity and visitor captured in all six styles (Arabic light, English dark) after the
  follow-up. `qa/profile-list-navigation-browser.cjs` is flaky (a 4px folder offset about one run
  in three, also with the committed files), unrelated to these rules.
- Not checked: decorated avatars or page decorations in the new styles, or a device.
