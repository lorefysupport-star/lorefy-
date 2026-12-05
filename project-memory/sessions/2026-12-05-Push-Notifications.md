---
kind: session
status: source-checkpoint
date: 2026-12-05
---
# Push notifications rebuilt

The owner asked for real lock-screen alerts for likes, comments, replies and follows, the way other apps do it.
Builds on [[systems/Community-Notifications]] and follows [[decisions/Apple-Foundation]].

## What was wrong

- The APNs provider token was signed again for every push. Apple refuses tokens that change more often than every 20 minutes.
- Alerts were Arabic only, never grouped, and dislikes were pushed too.
- The app badge was never cleared, and there was no way to mute one kind of alert.
- iOS asked for permission cold on sign-in. A reader who refused had no way back.

## What changed

- [dispatch function](../../supabase/functions/dispatch-notifications/index.ts):
  - reuses one provider token for 50 minutes
  - writes the alert in each device's language: the actor as the title, the action as the body
  - quotes the comment or reply, but never from a spoiler review or a spoiler post
  - groups likes and follows on one item ("Sara and 3 others") with `apns-collapse-id` and `thread-id`
  - keeps dislikes in the inbox only
  - respects `notification_settings`; the badge is the unread count
- [migration](../../supabase/migrations/20261205180000_notification_push_settings.sql): the owner-only `notification_settings` table (likes, comments, mentions, follows; on by default) and an unread index.
- [settings sheet](../../modules/lorefy-notification-settings.js) and [its styles](../../styles/lorefy-notification-settings.css):
  - Settings → Notifications opens a sheet with the lock-screen switch and four category switches
  - if iOS refused, the sheet shows how to allow alerts and an Open Settings button
  - the invite explains alerts before the one-time iOS prompt
- [native runtime](../../backend/lorefy-native-runtime.js):
  - sign-in never prompts; the invite comes after 25 seconds of use, and "Not now" waits 3 days (3 times at most)
  - an allowed phone registers silently
  - coming back from iPhone Settings with alerts allowed registers without asking again
  - the badge and delivered alerts clear when the last unread item is read
  - changing the language re-registers the device, so alerts follow it
  - the inbox shows a card while alerts are off
- [backend](../../backend/lorefy-backend.js): `getNotificationSettings` and `setNotificationSettings`.

## Evidence

- Chromium, with a fake iOS push plugin: invite; settings sheet in prompt, denied and granted states; inbox card. Checked in Arabic and English, at 390 and 320, in violet-light, dark, teal-dark and pink-light.
- The browser run found two bugs, both fixed:
  - a closing sheet blocked the next one from opening
  - the inbox card sat under the empty state
- `npm test` passes.

## Not done

- Live in production since 2026-12-05, with the owner's go-ahead: the migration (RLS on, 3 policies, no anon access) and `dispatch-notifications` version 9 (it answers 401 without the webhook secret). Not yet watched on a real alert.
- Client changes reach readers only with a new iOS build.
- Not tested on a real iPhone or in WebKit. `app-settings:` is not verified.
- New-chapter and author alerts are still device-local, with no server push.
- Xcode debug builds register as production (`LOREFY_PUSH_ENVIRONMENT` is never set), so they get no alerts. TestFlight and the App Store are fine.
