---
kind: session
status: source-checkpoint
date: 2026-12-05
---
# Profile shelf views fixed and set apart from the Library page

The owner showed favorite covers floating over the Lists tab and asked to re-check every view on the profile, and to
make the profile display and the Library section two separate settings. Follows [[decisions/Apple-Foundation]].

## What changed

- [library view](../../modules/lorefy-library-view.js): `lorefy.library.view.v1` is now the profile shelf only
  (visitors read it through `get_public_profile_appearance`, so no server change). The Library page uses
  `lorefy.library.page.view.v1` (`setPageMode`, `savedPageMode`, event `lorefy:library-page-view-change`). An unset
  page key falls back to the old key, and the first profile change copies that value into the page key, so the two
  never move together. Leaving the showcase view now removes `lf-showcase-*` classes, position, row and caption.
- [views CSS](../../styles/lorefy-library-views.css): Flow, Stack and Mosaic set `display` with `!important` inside
  `@layer lorefy-screens`, which beat the unlayered tab hide rule, so favorites leaked into Lists and Activity in all
  six layouts. The hide rule now lives in that layer. Empty "+" spines are hidden (the shelf shows real books only;
  their old placeholder styling in interface-settings.css was removed). The dash under showcase captions is gone on
  the profile too.
- [interface settings](../../modules/lorefy-interface-settings.js): the picker is relabeled "Profile shelf" /
  «عرض البروفايل» and Flow, Stack and Mosaic got icons (they had none).
- The page key is in the backend `SYNC_KEYS`.

## Evidence and limits

- Tests: [split test](../../tests/profile-library-view-split.test.js) plus updated fakes and pins. Full suite 3776/3776.
- Headless Chromium 390 Arabic (6 layouts x 7 views) and 320 English (classic, reader): no favorites on other tabs,
  no page errors. Switching the Library page to Mosaic left the profile on Bookshelf. Flow scrolls sideways by design.
- Pins `20261205-profile-views-v1`, SW cache `...-share-art-v51`. Mirrored to `ios-web` and `ios/App/App/public`.
  Not tested on a device. Visitor profiles were not re-checked.
