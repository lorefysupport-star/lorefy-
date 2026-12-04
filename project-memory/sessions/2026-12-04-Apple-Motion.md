---
kind: session
status: source-checkpoint
date: 2026-12-04
---
# Apple Motion Pass

## What changed

- Spring tokens: `--lf-spring` and `--lf-spring-bounce` in `styles/lorefy-system.css`
  are CSS `linear()` springs, with a cubic-bezier fallback for iOS before 17.2.
  The old fixed curves in apple-ui, explore-apple, ios-controls, product-tools,
  library-views, reading-recap and the nc keyframes in `lorefy-app.js` now use them.
- `LorefyContinuity.spring(response, damping, velocity)` builds Apple-style
  (WWDC18) spring curves: damping 1 by default, 0.8 only after a throw, and
  velocity given relative to the remaining distance. Motion durations are capped at 600ms.
- Sheets rise from the bottom edge, dialogs scale in, and their backdrop fades.
  Under Reduce Motion they use a short opacity fade instead of no feedback.
- Exit: the owner asked for sheets to leave the way they came (2026-12-04). This
  reverses the old "no clone" rule. The only copy is the removed sheet itself,
  made after its owner removed it. It is inert, `aria-hidden`, stripped of ids,
  and removed when the animation ends. It is skipped while a sheet is being dragged.
- Sheet drag (`lorefy-work-panels.js`):
  - pulling up past the top rubber-bands;
  - the release projects a flick with deceleration .998;
  - the spring takes the finger's speed;
  - the backdrop dims with the drag position.
  - A sheet caught mid-entrance stays under the finger, because the continuity
    pointerdown runs in the bubble phase after the drag code reads the position.
- The `.lf-studio-overlay` backdrop is `var(--lf-veil)!important`, typed with
  `@property --lf-veil` as `<color>`. Its `!important` used to override inline
  styles and WAAPI animations, so the scrim fade never showed. Animate
  `--lf-veil` there, not `backgroundColor`.

## Second pass: toggles and toasts

- **Switch knobs.** The continuity engine now watches `aria-pressed` and
  `aria-checked` after a tap. A `[role=switch]` knob slides to its new side
  (FLIP, spring .3).
- **Rebuilt controls.** Settings rebuilds its switch rows on every change, so the
  engine follows a control to its replacement by tag and `aria-label`.
- **Turning on.** Any other control that turns on (like, save, choices) gives
  its SVG a .82 → 1 spring bounce (damping .7). Turning off stays quiet, and
  tabs are left to the pill.
- **Toasts.** `.lf-product-toast` rises on the spring and leaves back down.
  `LorefyUI.toast` now points to it: before this, community toasts went to a
  `lorefy:toast` event that nothing listened to.
- **Measured in the browser:**
  - the knob slides about 21px over 408ms both ways;
  - the save icon goes from 0.85 to 1.008 to 1, and unsave does nothing;
  - the toast moves 24px → 0 and back out to 21px, then fades away.
- **Not done.** Global press release still snaps back. The app's `:active`
  transform rules differ per component, and a generic spring release would
  fight them. A rebuilt Settings switch changes its track colour without a fade.

## Verification and boundaries

- Full `npm test` passes. The browser demo measured computed values:
  - the backdrop fades in 0.08 → 0.5;
  - it follows the drag, 0.5 → 0.34 at 150px;
  - snap-back restores it and clears the inline value;
  - dismiss fades it to 0;
  - the sheet is caught mid-entrance at 405px with no jump;
  - no exit ghost is left behind.
- Synthetic pointer events need `pointerId: 1` (the mouse): `setPointerCapture` throws
  for unknown ids. Capture now runs first, so a throw changes nothing.
- Not checked: iPhone touch or frame pacing. A sheet that is already leaving
  cannot be caught. iOS 15–17.1 gets the cubic fallback, and on iOS before
  16.4 `@property` is missing, so the backdrop jumps instead of fading.
- Installed animation skills (gestures, animate, review-animations,
  animation-performance, choreograph) are pinned in `~/.claude/skills/*/SOURCE.txt`.
  They are instructions only.
