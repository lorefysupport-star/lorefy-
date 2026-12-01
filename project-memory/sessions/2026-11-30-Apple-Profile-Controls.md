# Apple Design profile controls

- Owner edit has a visible 44px action beside the profile connections; the
  avatar remains a shortcut. The editor restores focus to the actual opener.
- Public follow preserves its label, geometry and focus while pending. Counts
  change only after confirmation. A rejected follow reports a local error
  beside the button without reloading profile data.
- Profile tabs share a flat underline, separate from the glass toolbar and
  dock. A public Reader profile now has one Back control in the toolbar; its
  banner remains the actual artwork and retains the previous crop.
- `node qa/profile-apple-controls-browser.cjs` exercises owner and visitor in
  Normal, Panoramic and Reader with Arabic/English and dark/light/custom
  samples. The existing profile-display matrix checks all shelf modes and
  different favorite counts. Browser/source evidence only; no native build
  or production change.

## Second pass: profile overview, lists and activity

- Edit is now an intrinsic-width capsule with a visible glyph inside every
  layout; owner metrics retain their compact appearance and work by keyboard.
- Lists use compact rows with cover thumbnails, count and privacy, with
  independent owner removal. Activity filters share one material.
- Explicit tab changes reveal the first portion of the active panel when the
  dock would hide it. The Showcase rule no longer displays Overview under
  Lists/Activity. Short plain panoramic headers give the tabs more space;
  decorated headers keep their geometry.

## Third pass: recent reading and connections

- Recent activity shows titles and formats in a touch-scrollable row. Work
  navigation and cover retry are separate controls; the empty state opens
  the library.
- Owner connection rows use separate native buttons for opening a profile and
  changing the follow relationship. Visitor and owner identities share avatar
  fallback and bidirectional handle isolation.
- The empty character shelf uses visible, localized button text instead of
  generated content. The filled shelf and the profile toolbar are unchanged.
- `node qa/profile-secondary-browser.cjs` checks these surfaces at 320, 390,
  and 440 pixels, alongside the existing profile layout matrix. Changes are
  local and synchronized to bundled web assets; no native build or deployment.

## 2026-12-01: full profile and folder browser

- [Apple materials](../../styles/lorefy-profile-apple.css) and
  [profile rhythm](../../styles/lorefy-profile-refined.css) give the profile
  a clearer name, lighter floating chrome, distinct inline actions and
  separated compact reading values. Avatar/banner geometry and shelf modes
  remain unchanged.
- The [lists renderer](../../modules/lorefy-profile-sections.js) shares a
  folder shape between owner and visitor, with up to three decorative covers,
  readable labels, privacy, and a separate owner remove action. Folder details
  use a compact title and ordered items; back restores focus and position.
  Activity follows the same gutters, compact actions and empty-state styling.
- [Folder browser QA](../../qa/profile-folders-browser.cjs) verified four
  widths, both languages, dark/light/custom palettes, no private visitor
  folders, and correctly decoded local artwork. The list-navigation suite
  verified return position, focus, drafts, refresh and privacy.
- Four changed runtime assets were reversioned in the entry and precache;
  both bundled web copies match. No native build, upload or live mutation;
  physical-device and live-account acceptance remain open.

## Follow-up: closed folders, date-grouped activity, and library overview

- [Lists and activity](../../modules/lorefy-profile-sections.js): closed
  folders mount no cover images. Modern lists expose editing/deletion after
  opening; legacy removal keeps its existing route. Ranked items retain
  their cover and retry behavior. The activity feed groups its existing
  bounded post/review page by localized calendar date.
- [Overview library](../../modules/lorefy-reader-layout.js): existing reading
  statuses now have a selected state, titled work buttons, and a shortcut to
  the library. Favorite slots, profile artwork and public privacy rules are
  unchanged. Community shortcut labels no longer truncate.
- [Browser QA](../../qa/profile-folders-browser.cjs) exercises the design in
  owner and visitor demo profiles, both languages, four widths and the
  original layouts. The web assets were synced; no release or service write.

## Follow-up: theme-matched folder fronts

- This supersedes the closed-grid decision above. The grid shows the first
  three entries in order, inside the face of each folder. Empty folders and
  list detail headers retain the list-kind icon.
- The folder body now uses the profile palette's surface, fill, and border
  tokens instead of fixed colors. Previews remain decorative and lazy-loaded;
  the existing list visibility and nested-item navigation stay unchanged.

## Follow-up: open folder pockets

- The previous flush preview is superseded. Three ordered covers/portraits
  now rise between the folder back and its foreground pocket, with logical
  fan angles mirrored in Arabic. Empty folders still show the list-kind
  icon, and the shape follows the existing profile theme tokens.
- The preview is still one button, with no new network or navigation
  contract. Browser geometry checks verify both exposure and overlap,
  with narrow, desktop and landscape cases.

## Follow-up: reference-matched folder artwork

- The supplied folder reference replaces the narrow preview fan with a stack
  of three wide crops behind the pocket and a tilted copy of the lead cover
  next to the list title on its face. The title, count, and visibility stay
  in the regular caption. The existing theme, privacy and actions stay intact.

## Follow-up: compact folders and open-list detail

- The folder pocket has a defined folded lip and back layer. Captions are
  smaller, and the grid no longer exposes a delete button.
- Opening a list shows a cover stack, title, visibility and description above
  compact numbered rows. Owner-only options contain Edit and Delete; delete
  still requires confirmation. Older owned lists share this detail and keep
  their original editor via Edit. Public access rules are unchanged.
- Locally verified with focused unit checks and browser coverage for multiple
  sizes, AR/EN, ownership, privacy and keyboard navigation. The web changes
  are mirrored to both iOS asset copies. No device build or release.
