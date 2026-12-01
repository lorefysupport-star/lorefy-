---
kind: session
status: local-source
date: 2026-12-01
---
# Runtime budget

- `modules/lorefy-scroll-memory.js` skips the zero write on new scrollers.
  Reused containers still reset, nonzero positions restore instantly, and
  late content uses the existing bounded retry and cancellation.
- Library and Explore avoid the same default reset in their own layout
  effects. Explore captures position on scroll rather than reading geometry
  in the passive state-save effect, and does not rerank on loader status.
  Ingestion and reader safety changes still invalidate recommendations.
- `modules/lorefy-profile-header.js` batches geometry reads, reuses rectangles,
  and does not schedule profile work for unrelated DOM updates.
- Three local Chromium runs before and after, 390x844, 4x CPU, demo and
  no external assets: median Home return 2090 to 1640ms, Profile open
  1080 to 929ms, and layout count 81 to 74. Slow scroll frames were not
  consistently lower; no device FPS or live network claim. Repeat with
  `node qa/app-runtime-perf.cjs`.

[[systems/App-Boot]]
