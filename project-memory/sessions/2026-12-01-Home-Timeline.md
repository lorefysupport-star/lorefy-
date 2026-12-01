---
kind: session
status: local-source
date: 2026-12-01
---
# Home timeline

- Home places the audience selector just below its toolbar. Continue
  Reading is one compact row on For You when there is a saved checkpoint;
  work opening and progress editing remain distinct. Friend activity sits
  below the first four feed entries on that tab.
- For You starts with the existing eligible posts and reviews. It gives
  bounded boosts based on the current account's followed readers, saved
  library, and favorite works. Nothing older can gain more than 18 hours of
  ordering priority. Following reuses the existing following-only query
  and timestamp ordering.
- The existing deferred activity notice has a clearer action and uses the
  shared theme. An explicit reveal returns to the top after a successful
  refresh on the same tab/account; receiving the notice does not scroll.
- `qa/home-timeline-browser.cjs` exercises rank, following-only filtering,
  compact reading, thread return, and the reveal control in demo. No new
  network request, service contract, cloud mutation, or native release.

[[systems/Community-Notifications]]
