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

## Not done

- The App Store Connect privacy label must be updated by the owner to match.
