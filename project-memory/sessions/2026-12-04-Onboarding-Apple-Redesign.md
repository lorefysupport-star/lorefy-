---
kind: session
status: source-checkpoint
date: 2026-12-04
---
# Onboarding Apple Redesign

The owner asked for the post-sign-in start page and the format, genre and works
steps to be redesigned as one consistent Apple-style interface.

## What changed

- [Auth gate](../../auth/lorefy-auth.js): the header component `pe` is now one nav bar
  with a back circle, a progress capsule (`role=progressbar`) and the step count.
  - The preferences flow `X` has a scrolling step area, keyed by step, that enters
    from the direction of travel, and a docked status line plus a capsule action.
  - The labelled input `G` renders a grouped row.
  - The account form `fe` gains an initials avatar in profile mode, a centred intro,
    grouped fields, a segmented sign-up/sign-in switch, and a docked action. The
    email-confirmation screen uses the same "done" layout.
- [Auth flow styles](../../styles/lorefy-auth-flow.css) own every new `lf-ob-*` rule.
  - Removed: the old genre colour strips, the "Lorefy" header `::after` (it was white
    and invisible in light mode) and the `.lf-head`, `.lf-progress` and `.lf-sticky`
    rules.
  - `.lf-primary` text now uses `--ui-on-action`; before, it was white on the
    near-white dark-theme action colour.
- Formats: tiles with an SVG glyph per type and a ring that fills on a spring.
- Genres: capsule tags in two groups, "Fiction" and "Nonfiction" (`OB_NONFICTION`).
- Works:
  - capsule search with a clear button that returns focus to the field;
  - a removable picks strip;
  - one grouped list showing the cover, a two-line `dir=auto` title, and type and
    author;
  - an empty-results message.
- Bug fixed: a seventh pick used to drop the first one silently (`.slice(-6)`). It is
  now refused with `maxWorks`.
- Ready screen: the first three pick covers are fanned out.
- New strings, in both languages: maxWorks, picks, noResults, fiction, nonfiction,
  clear, remove.
- Versions: auth js is `20261204-onboarding-recovery-v2`, css is
  `20261204-onboarding-apple-v1`, and the service worker cache is
  `...onboarding-recovery-v31`.
- Mirrors: `ios-web` and `ios/App/App/public` were copied file by file; before the copy
  they matched the old source.

## Cascade notes

- `lorefy-design-system.css` loads after the auth flow and sets important rules for
  `.lf-auth .lf-title`, `.lf-btn`, `.lf-field`, `.lf-work-search` and `.lf-work.on`.
  The new rules outrank them through `.lf-ob` or `html` specificity.
- `.lf-auth button` forces `min-height: 44px`. Growth-features adds `.lf-touch-target`,
  which sets a minimum width of 44px, to small icon buttons. The 22px clear button
  overrides both and gets its 44px hit area from an `::after`.

## Verification and limits

- Full `npm test` passed: 3740 tests, after one fix to the new test
  `tests/onboarding-apple-redesign.test.js`.
- Browser demo checks:
  - Arabic and English;
  - dark and light themes;
  - all three steps, the empty search, and the ready fan;
  - profile completion;
  - edit mode, which saves three picks and skips the ready screen.
  - No console errors.
- Not seen in the browser: the sign-up and sign-in tabs. The gate always passes
  `sessionAccount` for the account stage, so they cannot be reached.
- Not checked on a physical iPhone.

## Follow-up fixes (same day, after commit 56a89ba)

- Password recovery: [index.html](../../index.html) mounts the gate with
  `startStep: "recovery"` for reset links. `fe` started in profile mode whenever a
  session existed, so a reset link showed the name and username form and the password
  could never be changed. Its initial state now honours recovery first:
  `f(n==="recovery"?n:i?"profile":n)`.
  - Recovery has its own subtitle, `recoveryBody`; the email-reset text did not fit.
  - Browser check: Arabic shows only the new-password field and "Update password",
    English shows the new subtitle, and profile mode is unchanged.
- The inline styles `Q` are global, and the app reuses `.lf-progress` for its
  continue-reading bar. Removed the retired `.lf-head`, `.lf-progress`, `.lf-genre*`,
  `.lf-mark` and `.lf-sticky` rules so in-app preference editing cannot restyle it.
  Also removed the unused `arrow` and `search` icons in `E` and the `selected`
  string.
- Tests: two more cases in `tests/onboarding-apple-redesign.test.js`.
- Not checked: a real reset link against Supabase. Only the gate state was checked
  in the demo.
