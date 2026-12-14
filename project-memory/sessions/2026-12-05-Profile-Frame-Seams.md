---
kind: session
status: source-checkpoint
date: 2026-12-05
---
# Profile frames: no stretched smudges in the top band and connectors

The owner asked to apply every frame to the profile, find what is wrong, and fix it. Follows
[[decisions/Profile-Frame-Geometry]] and [[playbooks/Profile-Frames]]: fixes sit in the shared painters, not per pack.

## Findings (Arabic dark, 390px, all 26 offered packs)

- Crafted and Halloween packs: clean at top and bottom.
- The 12 original packs on the profile are drawn by the restored renderer
  (restoration (`lorefy-frame-restoration.js`, removed 2026-12-14)). The ribbon joining each side rail to the
  crest was always 13px thick (`half:6.5`), while vine packs (amber, maple, woodland, twilight,
  midnight-bloom, night-gaze, crimson, signal-drift) have 1-3px rails. The 64px material strip of a few
  pixels of vine and leaves, blown up to 13px, showed as blurry bars and black smudges at the shoulders.
- The fallback page painter `paintPageArt` ([frame motion](../../modules/lorefy-frame-motion.js), used when
  the restored manifest fails) cut the top band into 5 slices and stretched the two connector slices
  about 6x, smearing leaves, the rose and the waves.

## What changed

- `railWidth` (restoration): median strand width down each side; `pageJoins` turns it into a connector
  `body` with the same 1.14x rule as the join (side art is 24px for its outer 22%), clamped 1.5-6.5.
  `headerConnectors` uses `j.body` instead of the fixed 6.5; joins without a measured body (crafted,
  Halloween, elven, atelier, tests) keep 6.5. Wide character packs (raccoon, fox, bunny) still reach 6.5;
  the tiger connector becomes about 9px, matching its rail.
- `measurePageArt` returns `seamLeft`/`seamRight`: the thinnest column with art (>=3 opaque rows) in the
  top band, searched from 8% to 45% from each side. `band()` draws the art at one scale and widens it only
  by repeating those two 1px columns. The wide-crest path (ribbon-bunny fallback, crest .9) is unchanged.
- Pins `20261205-frame-seams-v1` for both modules; SW cache `...-frame-seams-v41`.

## Evidence and limits

- Tests: [frame motion](../../tests/frame-motion.test.js) (seams avoid leaves, uniform pieces, only 1px
  columns stretch, art centre centred) and restoration (`frame-restoration.test.js`, removed 2026-12-14) (thin vine
  thin, wide ribbon 6.5, no measurement keeps 6.5). Full suite 3760/3760.
- Headless Chromium sweeps of the profile with every pack: Arabic/English, dark/light, 320/390/440px,
  normal/immersive/reader; no page errors or horizontal overflow. Not tested on a device.
- Not changed: the nav bar covers most of the bottom frame edge (established geometry); ribbon-bunny's
  connector texture is its ears' cross-section by design of the art.
