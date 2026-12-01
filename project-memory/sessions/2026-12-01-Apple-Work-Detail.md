---
kind: session
status: local-source
date: 2026-12-01
---
# Apple-style work detail

- `uploads/files/lorefy-app.js` and `modules/lorefy-review-editor.js` separate
  overview, chapters, reviews, and related work into named panels. Reviews no
  longer duplicate the reader filters; returning to Overview restores the last
  reader filter. Existing review drafts, status handlers, and share remain in use.
- `modules/lorefy-chapter-detail.js` supplies the chapter panel only when the
  work has a chapter context, localizes key controls at render, and restores
  focus when collapsing a chapter editor.
- `styles/lorefy-work-cinema.css` defines an artwork-to-theme transition, scoped
  glass, accessible control sizes, compact chapter rows and anchored sections.
  More, cover selection, reading status and the review editor remain available.
- Verification: `qa/work-apple-detail-browser.cjs` on local demo data and
  focused source checks. No provider, physical iPhone, launch or release claims.

## iOS control refinement

- The work section selector, reader filters and review editor share a single
  track with an RTL-aware selection indicator. The indicator follows the
  existing selection semantics and snaps under reduced motion.
- Action styles distinguish the prominent library and publish commands,
  borderless review action, round overflow, and grouped image toolbar.
  Existing related-work actions remain accessible as rows. No data changes.
- Chrome demo QA measures tab geometry and touch targets, checks normal and
  reduced motion, and exercises the existing section and sheet flows.

## Work options and reading status

- `styles/lorefy-work-studio.css` replaces the independent grids with a compact
  pull-down menu and a single reading-status radio list. The options menu uses
  an opaque themed surface over scrolling content; selection uses a trailing
  checkmark. Status keeps the existing save, removal, and progress callbacks.
- `modules/lorefy-work-panels.js` shortens the status header and preserves the
  full work title in the DOM. `modules/lorefy-chapter-detail.js` removes the
  duplicate visible menu title, keeping its accessibility label.
- `qa/work-apple-detail-browser.cjs` covers row geometry, RTL icon placement,
  keyboard selection and dismissal, and isolated demo save/reopen. No build.

[[systems/Explore-Works]]
