---
kind: session
status: source-checkpoint
date: 2026-12-05
---
# Five preset themes, soft tonal style and a redesigned profile editor

The owner sent five palette cards (teal, violet, blue, orange, pink; six steps each, dark to light) and asked to
redesign the profile editor completely, ship the palettes as ready themes with light and dark, and restyle light
and dark across the app in the same soft style. Follows [[decisions/Apple-Foundation]].

## What exists now

- [design system](../../modules/lorefy-design-system.js): `PRESETS` ramps, modes `<name>-light|dark`, helpers
  `isPreset`, `isTinted`, `presetName`, `themes()`. `presetPalette` builds light from the light end of the ramp and
  dark from the most saturated step; supplementary blue/green follow the accent. `palette()` still runs the 4.5:1
  readability fixes. Tokens add corner blooms in `--ui-page-wash` (used by every main page), `--ui-action-fill`,
  `--ui-on-action-fill` (contrast-checked) and `--ui-glow`.
- Legacy `pink` now normalizes to `pink-light` (Rose). The old `.is-pink` CSS rules that are token-based now also
  match `.is-custom` (presets add `is-custom`); the pink-only avatar hue filter no longer applies to anyone.
- [interface settings](../../modules/lorefy-interface-settings.js): "App theme" gallery of six cards (Classic plus
  the five) drawn as stacked capsules, a Light/Dark capsule toggle that keeps the chosen theme (`withBase`), and
  the custom color picker folded into "Your own color".
- [app](../../uploads/files/lorefy-app.js) profile editor (`lf-pe-*`): sticky header with Cancel, title and a
  pill Save (busy state), a preview card (banner, avatar, live name, handle, bio), capsule photo actions, preset
  photos and banners in a collapsible card, "About you" fields with counters and inline username validation
  (`aria-invalid`, help text with role alert), and social rows with brand glyphs. Upload ids, drag and the tabs
  enhancer contract are unchanged. Type badges use the accent tint for presets (`TC`).
- [soft themes CSS](../../styles/lorefy-soft-themes.css), loaded last and unlayered: rounder radii
  (10/14/20/26), gallery and editor styles, press scale with a reduced-motion fallback. Layered rules that
  set the save button and fields were changed at their source (ios-controls, settings-studio).
- [share studio](../../modules/lorefy-share-studio.js) uses the preset palette for share art.

## Server

[migration](../../supabase/migrations/20261205180000_preset_themes.sql) widens the theme check in
`get_public_profile_appearance` with the same guarded replace as the library-views migration. Applied to
production (owner-approved, 2026-12-05) from the Supabase SQL editor on qsroxmltioxqozmykens in one transaction,
with its `schema_migrations` row. Before: the old theme check and all five access/privacy/block guards were present
and the new one was not. After: the new check is in, the guards are unchanged, still security definer, execute
only for postgres, authenticated and service_role (not anon), history has 89 rows. Visitors now see preset themes.

## Evidence and limits

- Tests: [preset themes](../../tests/preset-themes.test.js) (modes round-trip, text/accent/filled-action contrast
  in all ten modes, editor validation markup, PGlite projection). Ten older tests were updated for the pink
  migration, the bloom wash and new pins. Full suite 3772/3772 before the last two small edits; affected files
  re-run after (114/114).
- Headless Chromium at 390 and 320, Arabic and English, light, dark and several presets: editor and gallery
  render, no page errors (only external image 429s). Fixed: social rows overflowed the card at 320 in English.
  The owner also switched themes live in the built-in browser. Not tested on a device.
- Pins `20261205-soft-themes-v1`, SW cache `...-share-art-v50`. Mirrored to `ios-web` and `ios/App/App/public`.
