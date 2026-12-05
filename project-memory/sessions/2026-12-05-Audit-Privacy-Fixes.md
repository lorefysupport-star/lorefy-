---
kind: session
status: source-checkpoint
date: 2026-12-05
---
# Audit fixes: privacy policy, reader name, encryption key

The owner asked for a full app audit, then approved the code-only fixes.
Follows [[decisions/Apple-Foundation]]. Server cleanup from the same audit waits for a separate go-ahead.

## What changed

- Privacy policy, dated 5 December 2026, in [the app page](../../privacy-policy.html), the legal site (`legal-site/public/privacy/index.html`) and the public Edge Function page (`supabase/functions/lorefy-public/index.ts`):
  - The old text said data is never used for targeted ads, but the app shows Google AdMob ads ([ads module](../../modules/lorefy-ads.js)).
  - New "Ads" section: banner and opt-in rewarded video, what Google collects, no iOS tracking prompt (so no advertising ID), the account id sent to Google only for reward checks, Google's consent form in the EEA and UK, and where to change that choice.
  - New "Notifications and purchases" section: the push token is kept and removed on switch-off, sign-out or account deletion. Purchases go through Apple; the signed proof and what was bought are kept.
  - `tests/legal-studio.test.js` pins the article hash on purpose; the hash was updated for this deliberate change.
- `PrivacyInfo.xcprivacy` (both `ios/App/App/` and `apple/` copies) now declares name, email, user id, photos, other user content and purchase history. All are linked to the account, none are used for tracking, and all serve app functionality. Before, it declared nothing.
- `ios/App/App/Info.plist` sets `ITSAppUsesNonExemptEncryption` to false. `app.json` already had it, but the Capacitor shell reads Info.plist.
- The unnamed-reader fallback "قارئ Lorefy" now goes through `uiText` in 7 places: [community](../../modules/lorefy-community.js) lines 111 and 377, and [growth features](../../modules/lorefy-growth-features.js) at 3882, 5405, 5480, 6913 and 6985. Names saved before this change stay as saved.
  - Two test harnesses that run a slice of the community module gained an Arabic `uiText` default.
- Cache keys for `lorefy-community.js` and `lorefy-growth-features.js` moved to `20261205-reader-name-v1`.

## Evidence

- Full suite: 3802 pass. `ios:prepare` and `cap copy ios` were run.
- In Chromium at 390 px, the privacy page shows the new sections and date, with no overflow or errors.
- In the English demo, no tab shows the Arabic fallback. The one Arabic name on Profile is the localhost demo account's own saved name, set in `index.html`.

## Production changes (owner-approved, 2026-12-05)

- `lorefy-public` deployed as version 20 (`verify_jwt` stays off). Before the deploy, the live version 19 had the same catalog, media and feed code as the source. Afterwards, `/privacy` serves the new text, and the other pages, a catalog search and the image proxy return 200.
- Schema `lorefy_backup_20260618` dropped. It held 2 tables and 6 rows, all from deleted accounts, and nothing referenced it. Migration `20261205143148_drop_deleted_accounts_backup_20260618` is in the repo.
- 4 `profile-media` files from 2 deleted accounts were deleted in the dashboard. SQL deletes from storage are blocked. No storage object without a live owner remains.
- Edge Function `lorefy-html-test` was deleted in the dashboard.

- App Store Connect App Privacy, published with the owner's approval:
  - The privacy policy URL now points to `lorefy-public/privacy`. The old `lorefy-help…chatgpt.site/privacy/` page still shows the 13 August text. Apple ships the URL change with the next app version.
  - Purchase History was added: app functionality, linked.
  - Advertising Data and Performance Data are now linked.
  - Performance, Crash and Other Diagnostic Data also list third-party advertising, per Google's AdMob disclosure page.
  - Tracking stays "No" for every type.

## Pre-submission check (later the same day)

- App Store Connect, read only, nothing saved:
  - Version 1.0 is still empty: no screenshots, description, keywords, support URL, copyright, build, review sign-in or contact.
  - App Information has no subtitle, categories, content rights or age rating.
  - Pricing and availability are not set.
  - 12 decoration in-app purchases are drafts.
  - App Compliance lists only the China mainland items. They apply only if China is chosen in availability.
  - The Business (agreements) page did not load.
- `config/lorefy-release.json` and `config/lorefy-build-public.json` now point privacy and support to `lorefy-public`, which serves the current text. `docs/APP_REVIEW_NOTES.md` links moved too. The app itself opens its bundled legal pages; `appUrl` is not read at runtime. `ios:prepare` and `cap copy ios` were run.
- The public terms page is still dated 13 August and does not mention ads or purchases.
- Profile-media sign 400s: every failing request carries a signed token that expired days ago. The source is `user_state`: 407 rows store signed avatar URLs, mostly in `lorefy.user.privateReviews.v2` (the `av` field, other readers' avatars too) and `lorefy.identity.v1`. The backend signs fresh URLs, but cached reviews keep the old ones until that work's reviews reload.
  - Fix: after each `pull`, `_renewStoredMediaUrls` in [backend](../../backend/lorefy-backend.js) re-signs expired profile-media links in stored reviews, saved reviews and saved posts. It writes the key back and sends `lorefy:stored-state`. It is not awaited, so sign-in does not wait. A failed sign keeps the old link, and an owner change writes nothing. Your own avatar in `lorefy.identity.v1` is already renewed by `_hydrateProfile`.
  - `tests/stored-media-renew.test.js` covers it. The backend cache key moved to `20261205-media-renew-v1`. Full suite: 3804 pass.
  - Not checked on a signed-in device. Whether the 400s stop shows in the Storage logs after users update.
- Lucide was not trimmed. Icons are looked up by name strings across many files, so a cut list could drop icons silently. The file loads from the device bundle, so the saving is parse time only.
