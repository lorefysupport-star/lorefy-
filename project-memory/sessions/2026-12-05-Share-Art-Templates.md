---
kind: session
status: source-checkpoint
date: 2026-12-05
---
# Painted share templates: three new designs for every image share

The owner asked for three new versions of every image share (my review, top lists, my recap), drawn with their
own GPT image model and designed with ui-ux-pro-max. Follows [[systems/Language-Media]].

## What exists now

- Codex CLI (owner's ChatGPT sign-in, image generation) painted three 1024x1536 backgrounds from a written
  brief: detail on the edges, a calm middle for text. Saved as `launch/share/{moon,ink,nebula}.webp`
  (1080x1620, about 360 KB in all). The SW treats `/launch/share/` as fresh assets.
- [composer](../../modules/lorefy-share-composer.js): templates `moon` (مكتبة القمر), `ink` (حبر), `nebula`
  (سديم), listed right after spotlight. Every composer share uses them: review, work, top, ranking, list,
  community posts. Each has its own fixed palette (`artTemplates`); for them the color tab hides the theme,
  custom colors and gradient and shows a short note. A user photo backdrop still replaces the painting. `loadPage` loads the painting through the share loader;
  if it fails the template draws its gradient instead of failing the export.
  - moon: covers in gilded arches, gold rank medals, ornament rule and a quote mark.
  - ink: light paper; oversized title, tilted paper covers, an ink seal with the score, numbered list rows.
  - nebula: glass panels and glowing glass cover cards with pixel stars; lists put the first pick on top.
- Recap ([growth features](../../modules/lorefy-growth-features.js)): `WR_STYLES` adds the same three looks
  to `wrRecapPoster(s, images, art)`, with a four-swatch picker (`.lf-wr-styles`) above both recap share
  buttons. Without its painting a design falls back to classic, so dark text never lands on a dark background.

## Evidence and limits

- Headless Chromium: all three templates x story/portrait/square x review/top in Arabic and English, recap
  picker and four recap images from the demo dashboard, plus recap with sample data. No page errors.
- Tests: composer list now has twelve ids; a new test checks the painting loads, the palette is fixed and
  a missing painting does not fail. Full suite 3768/3768.
- Pins `20261205-share-art-v1` for the composer, growth features and system styles; cache
  `lorefy-v721-public-profile-display-share-art-v45`. Mirrored to `ios-web` and `ios/App/App/public`.
- Not tested on a device or with the native share sheet. List layouts run left to right like the older
  templates.
