---
kind: session
status: source-checkpoint
date: 2026-12-04
---
# Updates, Taste Match and Banner Slots

The owner asked for four additions "in Apple style": follow authors with new-work alerts, a taste
match on visitor profiles, new-chapter alerts for works being read, and banner ads.

## What exists

- [Updates module](../../modules/lorefy-updates.js) with [its styles](../../styles/lorefy-updates.css).
  All state is `lorefy.user.*`, so account sync carries it:
  - `followedAuthors.v1` `{authorKey:{name, known, at}}`; `known` stays null until the first check
    records a baseline, so following never floods the bell.
  - `chapterFollows.v1` `[workId]`: the bell button on a work page. It used to be session-only React
    state (`[Ke,Lt]`); it is now `useStoredState`.
  - `chapterWatch.v1` `{workId:{md, last, at}}`; `md:'-'` means no trusted MangaDex match (retried weekly).
  - `updateAlerts.v1`: at most 60 alerts, ids `a:<author>:<work>` and `c:<work>:<chapter>`.
- Checks run on the device 8s after launch, on becoming visible, and every 30 minutes; at most 3
  items per kind per run; authors every 12h, chapters every 6h.
  - New works: `LorefyCatalogLoader.loadAuthor`, then `authorWorks` ids diffed against `known`.
    Only works from this year or last year (or without a year) alert, because a catalog can
    find old books later.
  - Chapters: works in "أقرأ حالياً" plus followed works with `md-`, `mal-manga|manhwa|manhua-` or
    `anilist-` ids. MAL/AniList ids are matched to MangaDex only when the MangaDex entry's
    `links.mal`/`links.al` equals the id (title search through the existing `catalog-mangadex`
    gateway). The newest chapter comes from the feed in English or Arabic.
- MangaDex sends no CORS header for other origins, so the feed needs the gateway:
  `catalog-mangadex?feed=<uuid>&...` maps to `/manga/<uuid>/feed` in
  [the public edge function](../../supabase/functions/lorefy-public/index.ts) and
  [the local api server](../../tools/lorefy-api-server.js); the id must be a UUID.
  Deployed to production on 2026-12-04 from the dashboard editor. Before the edit, the live code
  matched the local file without this branch (same SHA-256); after it, it matched the local file.
  Live checks: the One Piece feed returns chapter 1200, a non-UUID `feed` returns 400, and search
  and the static pages still return 200. `LorefyUpdates.checkChapters` in the preview, through the
  production gateway, raised `last` from 1199 to 1200 and created the alert.
- Bell: [native runtime](../../backend/lorefy-native-runtime.js) adds `allInboxRows()` (cloud rows plus
  `LorefyUpdates.rows()`) for the badge, mark-all and the list. `getInboxRows()` stays cloud-only,
  so older-page cursors and read receipts never see `upd:` ids; `markInboxRead` hands `upd:` ids to
  `LorefyUpdates.markRead`. [Notification center](../../modules/lorefy-notification-center.js) gains an
  "Updates" filter (`kind:'update'`), a feather glyph for new works and a book glyph for chapters.
  Rows open `/work/<id>`. Opening a work (URL `novel=`) marks its alerts read.
- Library cards (`.lf-library-card[data-work-id]`) get a "فصل جديد / New chapter" capsule while a
  chapter alert for that work is unread.
- Author page: "تابِع / Follow" beside the Top button (tinted secondary style). Both buttons use short
  labels with the full wording as `aria-label`, so they stay on one line at 390px.
- Taste match: `LorefyProductCore.tasteMatch(mine, theirs, workById)`, which needs 3+ works on each side.
  The score is 55% overlap coefficient (square-rooted) and 45% genre cosine. Shared favorites lead the
  list, and the top shared genre is named. The visitor profile shows a ring card (score, sentence,
  up to 8 shared covers) when signed in and not on your own profile. The viewer's side is read from
  this device's saved library; nothing new is sent. A genre with no Arabic label is left out of the
  Arabic sentence.
- Banners: [ads module](../../modules/lorefy-ads.js) `syncBanner()`: AdMob adaptive banner, native only,
  and off until config sets `LOREFY_ADS.bannerUnit` (no banner unit exists yet; only the rewarded
  unit). It shows only on tab screens, never with a dialog, work page, author page or reader profile
  open. It sits above the dock (`margin` is the dock's distance from the bottom). The
  `bannerAdSizeChanged` event sets `--lf-banner-height` and a scroll-end spacer. The owner never chose
  between AdMob and direct sponsors; AdMob was the default.

## Evidence and limits

- [Updates test](../../tests/updates.test.js) (7 tests); full suite 3769 passed.
- Live probe: One Piece (`mal-manga-13`) resolved to MangaDex a1c7c817… through the production search
  gateway; the local feed route gave chapter 1200 and created the alert end to end.
- Headless Chromium 390px, Arabic light and English dark (`lorefy.ui.lang.v1` sets the language;
  the demo resets library keys on boot, so seed after load and fire `lorefy:stored-state`): library
  badge, bell count 2, Updates tab rows, opening a row clears the work's alerts, follow toggle, and
  taste card 76–77% on qa-tester-01.
- Not tested: a native device. The banner is unverified (it needs a build and a banner unit), and so
  is iOS rAF timing. There are no push notifications; alerts appear only while the app runs. The
  premium/ad-free entitlement does not exist yet, so banners do not check it.
