---
kind: session
status: source-checkpoint
date: 2026-12-05
---
# Notifications inbox redesigned

The owner asked for a consistent, Apple-style notifications page.
Builds on [[systems/Community-Notifications]] and follows [[decisions/Apple-Foundation]].
The lock-screen alerts it shows come from [[sessions/2026-12-05-Push-Notifications]].

## What changed

- [notification center](../../modules/lorefy-notification-center.js):
  - rows are sorted into day sections: Today, Yesterday, This Week, Earlier (by local midnight)
  - likes and follows on the same review or post merge into one row ("Nora and 2 others liked your review"); the row carries `groupIds`, and opening it marks every merged alert read
  - each row is an inset grouped card row: the reader's photo over a monogram (two stacked when grouped) with a small coloured kind badge, the name in bold, the action, the quoted detail, then the time and an unread dot
  - filter capsules (All, Unread with a count, Mentions, Replies, Likes, Follows) and a round refresh button sit in one toolbar
  - the empty state has a bell mark and a hint; "Older notifications" is a capsule at the end
  - alerts the app made in this session stay under the list, so the empty note and "Older" stay last
- [styles](../../styles/lorefy-notification-center.css): all colours come from the `--ui-*` theme tokens, except the kind badges (system pink, blue, orange, green, grey). In-session alerts get the same grouped card look.
- [shared controls](../../styles/lorefy-ios-controls.css): the inbox filters were removed from the shared tab selectors. Their layered `!important` rules beat the inbox styles and hid the unread count.
- [runtime](../../backend/lorefy-native-runtime.js): `open` marks `item.groupIds || [item.id]` read. `cleanInbox` keeps `actor_avatar` only when it is an https address.
- Reader photos: [backend](../../backend/lorefy-backend.js) `listNotifications` looks up the actors' `profiles.avatar` in one query and signs each photo, the same way reviews do. A failed lookup leaves the rows and shows initials. The photo sits over the initial and is removed if it fails to load, so an expired cached link falls back to the initial until the next refresh. Alerts that arrive live show the initial until the list refreshes.
- [app](../../uploads/files/lorefy-app.js): the two alerts the app makes itself (chapter alerts turned on, review published) carry `txtEn`. The inbox shows it in English, and "Now" is translated. Alerts saved before this change stay Arabic.
- Cache keys for these files and `lorefy-backend.js` / `lorefy-app.js` moved to `20261205-inbox-v1`.
- Tests: `tests/notification-center.test.js` (day buckets, grouping, sentences in both languages, merged ids on open, photo over the initial, English session alerts), `tests/notification-backend-session.test.js` (photo lookup and its failure), `tests/notification-delivery-runtime.test.js` (only https photos survive cleaning).

## Privacy check (production, 2026-12-05)

- `profiles` rows are readable only by their owner, or when the profile is public and neither side has blocked the other. A private or blocking actor returns no row, so the inbox shows their initial and never asks for the photo.
- `profile-media` objects are readable by their owner, or when a public profile uses them as avatar or banner.
- Every stored avatar is a storage path (no raw URLs), which `_storageMediaUrl` signs.

## Not done

- Checked in Chromium at 390 and 320 px across four themes and both languages, with photos and a real chapter alert. No WebKit, device or VoiceOver pass.
- The client needs a new iOS build to ship.
