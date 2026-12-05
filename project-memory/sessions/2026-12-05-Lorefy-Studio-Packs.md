---
kind: session
status: source-checkpoint
date: 2026-12-05
---
# Lorefy Studio: four layered packs sold for Ink, with nameplate and theme parts

The owner asked for new packs better than the current ones, with a real layered frame system, add-ons and
animation in the style of Discord profile decorations, and for the frame system itself to improve. Choices:
four packs; add-ons are layered avatar decoration, profile effect, nameplate and profile theme; price in Ink.
Follows [[decisions/Profile-Frame-Geometry]] and [[playbooks/Profile-Frames]].

## What exists now

- [studio module](../../modules/lorefy-decoration-studio.js) registers renderer `studio` on
  `LorefyOriginalRenderers` and exports `packs`. Everything is drawn in code (no artwork files), so it
  stays sharp at any size. Packs: ink-dragon, celestial-library, phoenix-ember, aurora-crystal.
- Avatar decorations are layered: parts behind the photo are clipped outside it (`behind()`), parts in
  front (dragon head, celestial front orbit, phoenix crest, crystals) overlap it. The celestial front orbit
  is faint over the face on purpose.
- Page frame: rounded frame from the header cap line, running light, per-pack rail particles and corners,
  and an emblem in the header cap on a deep medallion so it reads on the light header.
- Profile effect: a 2.6s intro once per canvas (start time kept per canvas), then a quiet idle loop.
  Reduced motion draws one still frame.
- Nameplate and theme are CSS ([studio styles](../../styles/lorefy-decoration-studio.css)): the plate is
  always dark, so the name is forced white (the app's light rules use `!important`). Theme is a soft
  wash over `--ui-bg`.
- [shop](../../modules/lorefy-profile-shop.js): `PARTS` now has five keys (frame, page, effect, nameplate,
  theme). Every decoration object, preview and public projection carries all five. `inkPrice` packs skip
  App Store billing; ownership comes from `getInkDecorations()` (ledger rows with reason `decoration`).
  Demo mode treats them as owned. Buying is a two-tap confirm that calls `spendInk('decoration', id)`.

## Server (local migration only, not applied to production)

[migration](../../supabase/migrations/20261205120000_studio_decorations.sql): ledger reason `decoration`,
`private.studio_price` (600 for the four ids), `spend_ink` gains a `decoration` branch (same lock and
idempotency as freeze), `owns_decoration` also accepts a negative `decoration` ledger row, the paid-decoration
guard covers all five parts and Ink packs, and the public artwork patch adds nameplate and theme only after
checking the authorization lines are still there. Applying it to production needs the owner's go-ahead.

## Evidence and limits

- Tests: [studio SQL](../../tests/studio-decorations-sql.test.js) (price, idempotent spend, guard per part,
  projection, forged pack hidden, blocking) and [studio unit](../../tests/studio-decorations.test.js)
  (geometry, every kind paints, Ink price label, apply only when owned). Four older tests now expect the two
  extra parts. Full suite 3766/3766.
- Headless Chromium: Arabic dark and light at 390px and 320px, review sheets of avatar, page and effect.
  No page errors. Not tested on a device.
- Pins `20261205-studio-v2`; SW cache `...-studio-v43`. Mirrored to `ios-web` and `ios/App/App/public`.
- Community GitHub skills for art and motion were not installed (untrusted downloads); the owner can install them.

## Painted packs (GPT art, code motion)

- The owner asked for packs made with their own GPT. Codex CLI (signed in with their ChatGPT account,
  `%LOCALAPPDATA%/OpenAI/Codex/bin/<hash>/codex.exe exec`, image generation on) painted 8 transparent
  layers from a written brief: back ring (photo hole 28.2% of width), front pieces, emblem, page corner.
  `service_tier="flex"` is refused for ChatGPT login; use the config default.
- Layers live in `launch/decorations/studio/<art>-{back,front,emblem,corner}.webp` (resized, about 345 KB
  in all). Packs `moon-koi` (art `koi`) and `star-grimoire` (art `grimoire`), `hole:.29` so the ring fits
  the 400-unit canvas. Back and front sway together (so front pieces stay joined), with a light sweep,
  code particles, and per-pack rail particles and effects. The SW treats the folder as fresh assets.
- `private.studio_price` lists all six ids. Pins `20261205-studio-v3`, cache `...-studio-v44`. Suite 3767/3767.
- Production (owner-approved, 2026-12-05): applied from the Supabase SQL editor on qsroxmltioxqozmykens in one
  transaction. The Supabase connector reaches another account whose only project (mimutlitayvysrucrqnx) is
  empty; it was paused and got restored by mistake while looking for production. Before applying, the deployed
  `spend_ink`, `owns_decoration` and `guard_paid_decorations` matched the local files (spend_ink only differs in
  pasted whitespace). After: reason check has `decoration`, `studio_price` gives 600 for studio ids and null
  otherwise, the projection has the five parts and keeps crafted, security definer and grants unchanged (anon
  cannot execute), free originals still owned, random readers do not own studio packs. Not recorded in
  `supabase_migrations.schema_migrations` (SQL editor).

## Nameplate fix (reader layout)

- In the reader layout the name sits beside the avatar in a narrow column, so a name wrapped onto two lines and the pill grew into a
  tall oval over the handle. The plate was also too big in the scaled phone preview: `nameplate()` read screen-pixel rects and wrote
  them back as CSS pixels. It now divides by the ancestor scale, keeps the name on one line (nowrap, ellipsis) and shrinks the font
  to fit (floor 14px), measuring the text element box rather than its overflowing range. Padding is 16px sideways, 2px vertically.
- Checked: built-in browser at 1444px (reader layout, star-grimoire and phoenix-ember) and headless at 1444/390/320 in light and
  dark, with a long name: one line, plate ends above the handle and clear of the avatar. Pins `20261205-studio-v4`, cache
  `...-share-art-v46`. Suite 3768/3768. Not tested on a device.

## No empty band under the toolbar on small phones

- The owner marked the empty band between the toolbar and the frame on a 364px phone. Below 380px `profileHeader` and `pageLayout`
  in [frame motion](../../modules/lorefy-frame-motion.js) gave the crest its own 52px row (line 116). Now the line is 64 at every
  width and the crest sits between the button groups, for every renderer (studio, crafted, halloween, elven, atelier, restored,
  image page frames) and every profile layout. Connectors use the same lift at all widths.
- Tests that encoded the old row (frame-motion, frame-restoration, banner-repairs) now assert line 64 and the crest between
  the buttons at 320-375px; the controls-clear checks run at every width. Headless 320/364/390 in all six layouts, light and dark.
  Known: the card layout insets its buttons, so its crest gap is tight at 320px. Pin `frame-motion 20261205-studio-v4`, cache `...-v47`.

## Decorated profile toolbar under the status bar

- In the desktop phone preview the clock, signal and battery sat on top of the decorated profile toolbar. `--profile-frame-safe-top`
  read only `env(safe-area-inset-top)` (0 in a browser), while every other page uses `--nc-top` (48px there). It is now
  `max(env(safe-area-inset-top,0px),var(--nc-top,0px))`, so toolbar, crest, frame and banner all start below the status bar.
  The undecorated profile already did. Checked in the built-in browser (status bar ends at 165, buttons start at 184).
  Pin `frame-motion.css 20261205-studio-v4`, cache `...-v48`.

## Card layout controls and the follow-up list

- Card insets its banner by 12px and nudged its top buttons inward. On a decorated page that put them off the frame grid (and the
  basket and bell touched at 320px). The nudge in [profile styles](../../styles/lorefy-profile-styles.css) now skips
  `.has-page-decoration` (it is in a cascade layer, so an unlayered override cannot win), and the frame CSS puts the card controls
  back at 26px from the page edge. Headless 320 and 390: same button rects as the other layouts, crest between them.
- Checked from the owner's list: no count-only or unnamed buttons on profile, activity, home, explore, library, community,
  notifications or settings, and review actions name themselves (`label, count`); the October note is stale. The MangaDex
  feed gateway was already deployed on 2026-12-04. Pins `profile-styles`/`frame-motion.css 20261205-studio-v5`, cache `...-v49`.

## Migration history drift (read-only check, 2026-12-05)

- After the owner signed in, the SQL editor on qsroxmltioxqozmykens showed 46 rows in `supabase_migrations.schema_migrations`,
  the newest `20261029194223`. 42 of the 62 local files have no row with their version. About half were applied under another
  timestamp with the same name (dashboard or MCP applies stamp their own time). The other half have no row at all. A probe of
  each one's key object (tables, functions, patched function text such as `crafted-witch`, `'mosaic'`, `"cinema"`) found all
  21 newest present: 0912 social graph through 1205 studio. So production matches the source; only the history is behind.
- Risk: `supabase db push` would try to replay those 42 files (some use plain `create table`/`create function` and would fail).
  The fix is to record them as applied (`supabase migration repair --status applied <versions>` or the matching inserts),
  which writes to production and waits for the owner's go-ahead.
- Repaired (owner-approved, 2026-12-05): one SQL editor run inserted the 42 `(version,name)` rows, guarded by a check that
  `profiles`, `user_state`, `entitlements`, `community_posts`, `ink_ledger` and `work_votes` exist, `on conflict (version) do
  nothing`. No migration was re-run. Table now has 88 rows and all 62 local versions are recorded. The older remote-only rows
  (other timestamps, same names) were left as they are.
