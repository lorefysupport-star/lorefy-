---
kind: decision
status: accepted
date: 2026-12-02
---
# Apple Foundation

The owner asked for one Apple-style design across the app and approved replacing
Readex Pro with the system font. This supersedes the earlier rule to preserve the
project typography. Art, palette, custom colors, shelves and zero letter spacing
are unchanged. The fixed left-to-right tab bar (2026-10-21) also stays.

## Choice

- `--ui-font` is the system stack. Cairo still loads for exported share images.
- Eight `--type-*` rem tokens and four `--radius-*` tokens live in
  [design system](../../styles/lorefy-design-system.css). Use them, not literals.
- The root is no longer forced to 14px.
- The `*{margin:0;padding:0}` reset now sits in `@layer lorefy-reset`, declared
  first in [iOS controls](../../styles/lorefy-ios-controls.css). Unlayered, it
  silently erased every non-important margin and padding in the layered sheets.
- Large titles, inline navigation, back buttons, segmented controls and sheet
  actions are shared in iOS controls. Home mirrors with the document direction.
- Ratings use the feather everywhere. Arabic UI uses Western digits.

## Evidence and limits

[Foundation test](../../tests/apple-foundation.test.js) and browser checks in
Chromium at 390px and 320px, Arabic and English, dark and light. Windows renders
Segoe UI, not SF Arabic. Device rendering, VoiceOver and text scaling are unverified.
Removal of superseded CSS remains outside the work page.

## Screens on the foundation

- Work page (2026-12-02): centered cover and title, one prominent action, grouped
  rows. [Work cinema](../../styles/lorefy-work-cinema.css) is the sole owner of the
  identity; older identity rules were deleted from work layout, experience and
  surface. Chapter rows show art only when the chapter has its own image.

- Explore and search (2026-12-02): inset feature card that mirrors with the page,
  capsule search fields, three-up rails, opaque type captions, and plain type text in
  results. Removed two maintenance loops in growth-features that inferred a selected
  state from a retired purple and so cleared the search filter and chapter bell state.

- Library and profile (2026-12-02): search row, pull-down style selects, fill buttons,
  spacing instead of section rules, visible captions under profile metric icons (icons
  and compact height from 2026-11-05 are kept). The favorites list layout no longer
  forces itself visible on the Lists and Activity tabs.

- Settings, inbox and statistics (2026-12-02): the privacy hub joins the inset groups,
  inbox controls are fills, statistics cards drop borders and use Western digits.

- Account completion and onboarding (2026-12-04): see
  [Onboarding Apple redesign](../sessions/2026-12-04-Onboarding-Apple-Redesign.md).
  One nav bar (fill back circle, spring progress capsule, step count), a docked capsule
  action, grouped fields, glyph format tiles, capsule genre tags in two groups, and a
  grouped works list with a picks strip. The welcome screen is unchanged.

- Character rating, My lists and share image (2026-12-02): the owner found these
  inconsistent with the rest of the app. [Character studio](../../styles/lorefy-character-studio.css)
  is their sole owner, in `@layer lorefy-screens`, declared with the reset in iOS
  controls so its important rules outrank every unlayered and later-layered rule.
  Rating is one inset list (circle portrait, name, role as text, feather slider);
  lists use the inline bar, a podium board, a four-column cast with a numbered
  selection ring, and an inline delete confirmation. Back inside a list returns to
  the hub. All three screens' strings are localized.

- Share images (2026-12-02, supersedes the first share pass): the owner found the six
  frames without Lorefy identity. [Share composer](../../modules/lorefy-share-composer.js)
  now draws the brand procedurally: the pixel feather (rounded cells, white to violet),
  the four-point sparkle, a violet halo, pixel rules, and ratings as five pixel feathers
  that fill from the reading side, followed by the number. Frames: Poster (glowing cover,
  centered), Gallery (pixel-dot frame), Journal (dot grid and tape), Cinema (pixel
  sprockets, fade into the page), Ticket (stitched border, pixel tear, mirrored stub,
  barcode when unrated), Polaroid (lavender paper, tape, sparkle sticker). Default palette
  is Lorefy Night (#0e0718 to #2a1257, accent #7b2fd6); Dawn, app colors and custom remain
  (`settings.theme`; `followTheme` mirrors app). Preferences saved before
  `lorefy-identity-v2` reset the template once. The sheet has a title per kind, size as a
  segmented control under the preview, and three tabs: Frame, Colors (theme chips, custom
  colors only when Custom, gradient, photo) and Text (title, font, toggles, text).
  Three more frames (same day, owner request): Pixel (the cover redrawn as rounded pixel
  cells in an app-icon frame), Orbit (a cover moon with a dotted orbit; lists become a
  constellation of circles joined in rank order) and Shelf (covers standing on glowing
  shelves; a single cover gets a spotlight and a reflection). Their layouts are in
  `extraPlan`, drawing in `drawExtra`.
  Evidence: share tests and Chromium renders of all frames, Arabic and English, night and
  dawn, story, post and square. Device rendering is unverified.

## Cleanup

- Wave 1 (2026-12-02): removed 381 rules and trimmed 49 selector lists whose
  selectors require an lf-* class that no app source renders (about 62 KB, 301
  !important). A class counts as live if its name, or a dash prefix followed by a
  quote or +, appears in modules, uploads/files, backend, auth, config, monitoring or
  the HTML entry points; classes inside :not/:is/:has never count as dead.
  Evidence: computed-style fingerprints of 19 screens and sheets matched before and
  after, apart from cover-load timing and scroll offset. Four tests asserting removed
  selectors were dropped. Shadowed (overridden) rules are not yet removed.

- Wave 2 (2026-12-02): removed 280 overridden rules from the four oldest sheets (ui,
  system, redesign, apple-ui). A rule went only if blanking it changed no property it
  declares on any element it matches, across 26 screens and sheets in Arabic dark 390px,
  English light 390px and Arabic light 320px. Rules that never matched were kept, as were
  html/body rules, rules pinned by tests, and pairs that duplicate one value (overflow,
  contain, scroll-behavior): removing both at once changed the page. Other sheets are
  not yet swept.

- Wave 3 (2026-12-02): the same sweep over the remaining 50 sheets (all but design
  system, legal, iOS controls and the wave 2 sheets) removed 227 overridden rules from
  38 files (about 13.5 KB, 125 !important). Any rule that shared an element and
  property with another no-effect rule was kept, as were ten rules pinned by tests.
  Fingerprints matched in all three modes; the only difference was the More menu's
  first item, whose :focus-visible fill depends on window focus.

[[00-Home]] | [[playbooks/Apple-Interaction-Quality]]

## Apple-style symbols (2026-12-04)

Owner asked for Apple icons everywhere and chose option 1 of three: Apple-style Lucide rather than real SF Symbols (only obtainable from Apple's Mac app, and licensed for Apple-platform apps, not as copied web assets) or emoji (which HIG rejects for controls: no theme tint, inconsistent per device, screen readers read the emoji name).
- `index.html` host shim: `symbolStroke(size)` = clamp(36/size, 1.5, 2.25), so the drawn line stays about 1.5 px at any size, like SF Symbols' regular weight. Explicit `strokeWidth` props and CSS `!important` rules (nav 1.7, community 2, review 2.1) still win.
- `lucide.createIcons` is wrapped once to give `<i data-lucide>` icons the same weight (marked `data-symbol`).
- Bottom tab bar: the selected tab draws a filled glyph (`filled:h` in `uploads/files/lorefy-app.js`; glyphs for Home/House, Compass, BookOpen and User drawn for Lorefy on a 24 grid in `FILLED`, holes via evenodd).
- Guarded by tests/apple-symbols.test.js. Verified in the browser on all four tabs; not on a device.

## Preset themes (2026-12-05)

Five owner palettes ship as preset themes with light and dark, plus a soft tonal style (rounder radii, corner blooms, filled pill actions) and a redesigned profile editor: [[sessions/2026-12-05-Preset-Themes-Profile-Editor]].
Profile shelf views no longer leak into other tabs, and the profile shelf and Library page now keep separate view settings: [[sessions/2026-12-05-Profile-Library-Views]].
The review composer was redesigned around a large score, draggable feathers, verdict pills and collapsible extras: [[sessions/2026-12-05-Review-Composer]].
Push notifications were rebuilt: alerts in each device's language with the comment text and grouping, per-kind switches, an invite before the iOS prompt, and badge clearing: [[sessions/2026-12-05-Push-Notifications]].
The notifications inbox was redesigned: day sections, grouped likes and follows, reader photos with kind badges, filter capsules, and English text for the app's own alerts: [[sessions/2026-12-05-Inbox-Redesign]].
An app audit led to a privacy policy that covers AdMob ads, push and purchases, a matching iOS privacy manifest, the export-encryption key, and an English fallback reader name: [[sessions/2026-12-05-Audit-Privacy-Fixes]].

## 2026-12-12 · Reading surfaces

The shared reading layer in `styles/lorefy-reading.css` follows the reset and
precedes per-screen skins in the important cascade. It replaces competing dock,
segment and book-card treatments. Keep material and text colors theme-relative
except for the contrast scrim on artwork. Both operating-system and app motion
preferences constrain transitions. The continuity engine owns cover movement.

- `modules/lorefy-home-rails.js` keeps snap scrolling with manual paging and
  presents local picks under a separate label when new releases fail.
- `modules/lorefy-explore-studio.js` keeps paging controls outside the keyed slide.
- `modules/lorefy-library-cinema.js` distinguishes a first shelf from empty search.
- `modules/lorefy-author-page.js` uses work art behind the original portrait.
- `modules/lorefy-interface-continuity.js` matches visible decoded covers on navigation.

Chrome preview checks covered Arabic dark at 390px, English light at 350px and
Arabic custom light at 320px. Paging, discovery selection, feed, library and
profile passed with external requests blocked. Live cover art, work detail,
author and settings were separately inspected in demo mode. Native gesture
timing, hardware performance and signed-in writes remain unverified. No release.
