---
kind: session
status: source-checkpoint
date: 2026-12-04
---
# Taste Recency

The owner asked that onboarding choices be the base of each reader's library and
recommendations, with a separate algorithm per account that changes with what the
reader follows now and later.

## What already held (audited, unchanged)

- One engine in [app](../../uploads/files/lorefy-app.js) serves Home and Explore:
  `buildTasteProfile` and `personalizedWorks`. Onboarding formats add 70 to the
  type and a +500 ranking boost; genres add 68; seed works add 105. Library status
  (reading 70 plus progress, done 58, wishlist 30, paused -34, dropped -70),
  favorites 92, chapter follows 38, reviews and Explore feedback add on top.
- Per account: the backend clears every account key, including
  `lorefy.recommendations.*`, when another user signs in, and pulls that user's own
  `user_state` row. The ranking cache key includes the account id.

## Gaps fixed

- No sense of time. Library weights are now multiplied by `tasteRecency`, which
  is 1.3 for today, about 0.88 after 45 days, and never below 0.45. The last
  activity per work comes from the reading diary (`lorefy.user.readingDiary.v1`,
  which is synced), read by `diaryLastActive`. Works with no diary event keep
  weight 1. Onboarding weights never decay.
- Home did not pass recommendation feedback, so "not interested" and "more like
  this" only changed Explore. `personalizedWorks` now reads the feedback itself.
- The cache key includes the last-activity map and the day.
- Explore check (owner asked): the onboarding format boost (+500) walled off any
  format not picked at onboarding, so reading four novels this week brought zero
  novels into "You might like". A format with non-paused, non-dropped activity in
  the last 60 days now gets the same boost. The type affinity term is capped at
  140 so one busy format cannot erase the onboarding formats.
  - Demo result, top 20 (onboarding manga and manhwa, four mystery novels being read):
    reading this week gives 14 novels, 4 manga and 2 others; the same novels last
    active a year ago give 11 manga and 9 manhwa; an empty library gives 11
    manhwa and 9 manga. Explore's hero and "You might like" followed.
  - The ranking test harness gained `STATUS_DROPPED`, which the app defines.

## Evidence and limits

- [Taste adaptation test](../../tests/taste-adaptation.test.js).
- In the browser demo, a novel finished two days ago put 12 novels in the top 12;
  the reverse gave 5 manga and 6 novels. Home and Explore rendered with no errors.
- The diary keeps the newest 300 events; older works fall back to weight 1.
- Not checked against a real account in production.
