---
kind: session
status: source-checkpoint
date: 2026-12-05
---
# Review composer redesigned

The owner asked to redesign writing a review and rating a work from scratch, because it is the most-used place in
the app. Follows [[decisions/Apple-Foundation]] and replaces the tabbed composer from
[[sessions/2026-10-17-Review-Editor-Owner]].

## What changed

- [review editor](../../modules/lorefy-review-editor.js): `LorefyReviewComposer` was rewritten. The props contract
  from `lorefy-app.js` is unchanged. The new order is:
  - the work, lit by its blurred cover
  - a large score with a word (`ratingWord`: Disappointing … Masterpiece / مخيّب … تحفة)
  - five feathers you tap or drag at quarter steps (`pointerRating`, mirrored in Arabic), with − / + buttons
  - Recommend / Not for me pills
  - a growing text area with a spoiler switch and a counter
  - collapsible rows for detailed ratings, a memorable moment and images; a row opens by itself only when it
    already has content
  - Top-4 characters
  - a footer that says why Publish is disabled
- Touch input:
  - A finger rates only on a tap or a sideways drag, so scrolling the sheet over a feather row does not rate.
  - A mouse rates on press.
  - The hidden range input stays for the keyboard and VoiceOver.
- Hooks kept for other code and tests: `lf-rating-sheet`, `data-review-mid`, `data-lf-review-ranking` (used by
  growth features), `lf-rating-footer`, `#lf-rating-text`, `#lf-rating-moment`, `lf-rating-number`, and
  `data-review-dislike`. `data-review-view` tabs are gone.
- [composer CSS](../../styles/lorefy-review-editor.css):
  - Fully rewritten with `lf-rv-*` classes and theme tokens only.
  - It now loads after `lorefy-soft-themes.css`, so it wins over legacy `.lf-rating-*` rules.
  - The feather fill uses `clip-path`, with an RTL variant.
  - Covers reduced motion and reduced transparency.

## Evidence and limits

- Tests: [design test](../../tests/review-composer-design.test.js), which covers the words, pointer mapping, mouse /
  touch / scroll cases and the footer hint. Pins and expectations were updated in quarter-ratings, work-studio,
  cover-media, ui-unity and work-byline. Full suite 3780/3780.
- Headless Chromium at 390 and 320, Arabic and English, in violet-light, dark, teal-dark and pink-light. Dragging set
  4.25–4.50 and enabled Publish, with no page errors.
- Pins `20261205-review-composer-v1`, SW cache `...-share-art-v52`. Mirrored to `ios-web` and `ios/App/App/public`.
- Touch follow-up: emulated phone (Chromium, `hasTouch`, real CDP touch events) at 320 px in Arabic and English.
  - A tap rated 3.00.
  - A sideways drag rated 5.00.
  - A 145 px vertical scroll that started on a detailed-rating row left every rating empty.
  - The RTL fill computes `inset(0 0 0 X%)`.
- Top-4 character names in the composer now wrap at spaces into up to two lines; the slot has no side padding. They
  are no longer cut off ("Charac…") at 320 px.
- Not tested on a device or in WebKit/Safari, and safe areas were not checked. There are no haptics in the web layer.
