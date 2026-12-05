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

## Launch speed pass (owner sent a "31 speed fixes" video)

Measured in Chromium at 390 px with a 4x CPU slowdown, demo mode, service worker off.

- Google Fonts was render-blocking: its stylesheet took about 3 s and first paint waited for it (3220 ms).
  - Removed the Google Fonts links from `index.html` and the four legal pages.
  - Canvas share art still names "Cairo". `styles/lorefy-share-composer.css` now maps "Cairo" to the bundled `assets/share-fonts/cairo*.woff2` (400 to 700, like "Lorefy Cairo"). Heavier canvas weights (800 to 950) now render at 700.
  - `styles/lorefy-legal.css` uses the system font, per [[decisions/Apple-Foundation]].
  - Result: first paint 3220 ms to about 490 ms, and load 4857 ms to about 2000 ms. No font requests leave the app.
- `normalizeText` in `modules/lorefy-catalog-identity.js` ran 52,703 times on 3,612 distinct texts at startup. Its 512-entry memo thrashed.
  - The limit is now 8192, still capped at 256 characters per input.
  - Result: catalog-identity self time 391 ms to 214 ms. `normalizeText` alone went from 155 ms to 37 ms.
- Checked and already fine: lazy images on all four tabs, search debounce (one request round per query; the repeated AniList and MangaDex calls are per-language queries), timeouts on outside APIs, and database indexes (the advisor shows no missing ones).
- Not applicable to a Capacitor app on Supabase: CDN, compression, Redis, load balancing, server rendering, AI streaming, connection pools, and servers close to the database.
- Not done:
  - Splitting startup JavaScript (122 files, about 5.9 MB, mostly the 1.46 MB catalog part). Script parse is the largest remaining cost: about 1.9 s of "program" time at 4x.
  - List virtualization.
  - Real-user monitoring.
- Realtime WAL polling is the top database statement: 3.1 million calls, 6 ms mean.
- Cache keys moved to `20261205-local-fonts-v1` (share-composer and legal CSS) and `20261205-text-cache-v1` (catalog identity, loader and workers). Full suite: 3804 pass.

## Startup follow-up: what actually delays the first screen

The owner asked to (A) load catalog data after first paint and (B) load share, shop and character modules on demand. Both were measured first (4x CPU, demo, medians):

- (A) Deferring catalog part01: no gain. The tab bar showed at about 2.4 s either way, with the same works count. Not applied.
- (B) Share studio, share composer, profile shop and character system each cost about 1 ms of script evaluation at startup. Character system is called synchronously in many places, so deferring it would change behavior. Not applied.
- Real costs found:
  - Signed-in (live) startup waited on network requests one after another before mounting: entitlements, then the account pull, then custom-artwork links. Demo mode skips all three, so the timings above do not include them.
  - Style recalculation: after each render about 1,300 elements recalculate (100 to 160 ms each at 4x). Removing all 241 `:has()` rules as an experiment saved about 465 ms (16%) of time to tab. Not done: a rewrite is large and risks visual changes.
  - Catalog cleanup at load: about 170 ms in `lorefy-catalog-quality.js` and 120 ms in `lorefy-catalog-identity.js` at 4x.
- Fix applied (owner chose this option): in the mount script in [index.html](../../index.html), `preparePremiumState` now starts before `BE.pull` and is awaited after it, so the two requests overlap. `LorefyArtwork.hydrate` is no longer awaited; it already sends `lorefy:stored-state` and `lorefy:artwork-ready` when links resolve, so custom covers fill in just after mount. `tests/startup-network-order.test.js` pins the order. Full suite: 3806 pass. `ios:prepare` and `cap copy ios` were run.
- Not measured on a device or with a live account. Custom covers may appear a moment after the first screen.
- Unverified observation: `BE.pull` clears every `lorefy.user.` key, including the cached `lorefy.user.premium.v2` flag, when it replaces local state. The in-memory `LOREFY_FEATURES.premium` stays correct.

## Open from the saved copy, then sync (owner-approved)

- A returning signed-in account now opens from its saved local copy. The mount script in [index.html](../../index.html) checks the conditions: live mode, `lorefy.activeUser.v1` equals the session user, a saved identity with name and username, preferences with `onboardingVersion` 2, and no password recovery. If all hold, `mountApp()` runs first, then `refreshSavedAccount` does the work in the background:
  - Pulls the account, waits for the entitlement check, then confirms the session is still the same user.
  - Starts sync. Sync must start after a pull, because `push` diffs local state against the pulled server copy (`_stateBase`).
  - Sends `lorefy:stored-state` for each `lorefy.*` key that changed, and always for `lorefy.user.premium.v2`. This is the same pattern `refreshAccount` already used.
- New devices, accounts that changed, and unfinished onboarding still wait for the pull before choosing a screen.
- `tests/startup-network-order.test.js` runs the real mount script in a VM with a scripted backend. It covers three cases: a returning account renders before the pull ends, a new device waits, and signing out during the pull leaves sync off. Full suite: 3807 pass.
- Known limits:
  - Edits made between the end of the pull and the start of sync are not staged as pending. Sync's first push still sends them, because it diffs against the pulled copy.
  - Screens that read localStorage directly, without `lorefy:stored-state`, show the saved copy until their next render.
  - Not measured with a live account or on a device.

## `:has()` cost split (measured, not changed)

Total style-recalc time to the tab bar, at 4x CPU, median of 3 runs. The baseline is about 600 to 640 ms.

- Removing all 241 `:has()` rules: about 345 ms (minus about 270 ms).
- Removing only the rules anchored on `.lf-app`, `html` or `body` (about 106): minus about 100 ms.
- Removing only descendant-argument rules: minus about 170 ms.
- Removing any single file: little or no change (home-cinema about minus 80 ms).

The cost is not additive per file, so the full gain needs every `:has()` rule replaced by state attributes set from the app. That is a cross-screen refactor with visual risk; it was not started.

## TestFlight beta preparation (owner request, same day)

- Build number moved 38 → 39 in `app.json` and both `CURRENT_PROJECT_VERSION` entries in `ios/App/App.xcodeproj/project.pbxproj`. Build 38 was built on EAS on 2026-12-04 but never submitted, and later commits changed the app, so a new build needs a new number. `ios:prepare` and `cap copy ios` regenerated `lorefy-runtime.js` with `"buildNumber":"39"`.
- Checked: Release `APS_ENVIRONMENT` is production; Sign in with Apple entitlement present; `ITSAppUsesNonExemptEncryption` false; AdMob app id set; `eas.json` submit profile has the App Store Connect app id and team.
- `npm run apple:audit:strict` still lists two owner items from `config/lorefy-release.json`: `privacyNutritionLabelVerified` and `contentRightsVerified`. Neither blocks a TestFlight upload; both matter before App Store review. They were left for the owner to confirm.
- Full suite before the bump: 3807 pass. The 107 build and release tests pass after it.
- Git: the branch was pushed to GitHub. Git LFS prune found nothing to remove. Tracked `.log` files under `qa/` and `output/` are cited as evidence in project memory and were kept.
- No EAS build or TestFlight upload was started.

## Pre-upload check of push and sign-in (owner request, build 39)

- Push, server side, read in production:
  - The trigger `dispatch_notification_push` on `public.notifications` is enabled. It posts to `dispatch-notifications` with the vault secret `lorefy_push_webhook_secret`.
  - 30 iOS device tokens are registered, all `production`, last seen 2026-12-04.
  - A probe through `net.http_post` with the vault secret and an all-zero notification id returned 404 `notification_not_found`. So the secret is accepted, the APNs environment variables are set (otherwise 503), and the database lookup works. Nothing was sent to any device.
  - No notification has been created since 2026-11-29, so version 9 has not yet sent a real alert. APNs acceptance of the key needs one real alert after install.
- Push, app side: the `@capacitor/push-notifications` plugin is in `CapApp-SPM`. `AppDelegate` forwards the APNs token and failures. Release `APS_ENVIRONMENT` is production, which matches TestFlight.
- Sign in with Apple and Google: `backend/lorefy-ios-oauth.js`, `lorefy-ios-bridge.js`, the entitlements, the URL schemes (`com.lorefy.app`, `lorefy`) and the Capacitor config are unchanged since before the last real sign-ins in `auth.identities`: Apple 2026-12-04 (303 identities), Google 2026-11-24 (180).
- The 48 auth, sign-in, push, notification, startup and session test files pass: 601 tests.
- EAS CLI 28.1.1 is signed in as the account owner of `lorefy`.

## Build 39 uploaded (owner-approved)

- A first EAS build with `--auto-submit` (6ead7caa) was canceled before it finished, because the owner said not to send the beta to anyone.
- EAS build 5c145eed-4f21-4725-8e90-19d1d390306e finished as 1.0 (39), using frozen remote credentials.
- Submitted with `--no-auto-testflight-setup` and no groups: submission d870a7b9-4a1f-4a08-9770-e8f01ef953a0 uploaded to App Store Connect. No testers, groups or "What to Test" were set.
- Owner direction: they will add specific testers themselves.
- Not checked: whether the existing internal group still has automatic distribution. Build 39 declares no non-exempt encryption, so such a group would get it after Apple processing.
