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

## Author page "Like null" fix (found while making marketing shots)
- Before votes load, or for a signed-out reader, the author page vote buttons read "Like null" / "Dislike null": `replaceChildren` prints a `null` child as the text "null".
- Fix: `modules/lorefy-author-page.js` paintVotes passes `''` instead of `null`; a regression assert sits in `tests/author-page.test.js`. Ran `npm run ios:prepare` and `npx cap copy ios`. Not in build 39; it ships with the next build. Not committed yet.

## Profile loading and light lag (2026-12-06)

Owner report: "light lag" in the app and slow profile pages. Measured in Chromium with 4x CPU throttling (a phone proxy, not a device measurement).

- **Visitor profile load** (`backend/lorefy-backend.js` `getPublicProfile`): about 11 network round trips ran one after another (social, artwork, appearance, lists, top authors, post count, then each image signature). They are independent, so they now go in two waves: all projections together, then all image signatures together. The error order, null-row result, optional fallbacks and account-change rejection are unchanged. Test: `tests/profile-read-session.test.js` "one wave" fails on the old code.
- **Profile header re-measuring** (`modules/lorefy-profile-header.js`): every change inside the page (covers, shelves) and no-op rewrites of the page `class` forced a full-page layout. It now reacts only to header changes, page mounts and real attribute changes. Measurements during profile open went from 175 to 70.
- **Catalog title policy** (`modules/lorefy-catalog-policy.js`): the 1024-entry text cache thrashed on an 8k+ catalog, so every pass re-normalized every title. Verdicts are now kept per work in a WeakMap until a title changes. Test in `tests/catalog-content-policy.test.js` fails on the old code.
- **Catalog part notify** (`modules/lorefy-catalog-loader.js`): quality, identity and refresh now run as separate idle steps instead of one 400–600ms task. Library-switch max frame went from 417–483ms to 217–333ms (4x). Test: `tests/catalog-notify-yield.test.js`.
- Cache pins bumped to `20261206-perf-v1` for the four files. `ios:prepare` and `cap copy ios` done. Full suite 3810/3810.

Still open (measured, not fixed): profile tab first paint is ~0.85–1.2s at 4x. Its biggest parts are style recalculation (241 `:has()` rules; removing the 151 app-level ones cut recalc by 30% in a probe) and the React render. The whole-catalog quality/organize passes still run on each part load, only split. Not verified on a physical iPhone. Not committed.

### Follow-up: screen attribute and watcher test (2026-12-06)

- **Screen-wide `:has()` rules** (99 rules in `styles/lorefy-home-cinema.css`, `lorefy-work-cinema.css`, `lorefy-explore-cinema.css`, `lorefy-explore-studio.css` and `lorefy-library-cinema.css`): `.lf-app:has(.lf-home-cinema)` and the detail, library and explore variants are now `.lf-app[data-screen=main|detail|library|discover]`. The root sets `"data-screen":x` in `uploads/files/lorefy-app.js`. Specificity is unchanged: one class inside `:has()` weighs the same as one attribute. A browser check on home, explore, library, profile and a work page found the old `:has()` test and the new attribute agree on every screen. Style recalc when opening the profile tab dropped from 836ms to 646–785ms (4x, two clean runs, noisy). Guard test: `tests/screen-attribute.test.js`; `tests/home-cinema.test.js` updated.
- Left on purpose: `html:has(.lf-detail-page)`, `html:has(.lf-character-page)`, `.lf-app:has(.lf-public-profile-page)`, `.lf-app:has(.lf-studio-overlay)` and the component-level `:has()` rules (few, or tied to overlays outside the screen switch).
- **Header watcher test**: `tests/profile-header-extent.test.js` now checks that a shelf or cover change and a same-value class rewrite do not re-measure, while a header change and a real class change do.
- **Not changed, by choice**: a visit to a blocked or missing profile now sends the other projection requests in parallel and they are thrown away. Checking first would add a round trip to every normal visit.
- Pins `20261206-perf-v1` for `lorefy-app.js` and the five CSS files, plus the tests that pin them. `ios:prepare` and `cap copy ios` done. Full suite 3812/3812. Not committed; not verified on a physical iPhone.

## Wider catalog and covers for works without one (2026-12-06)

Owner request: a wider library, mainly novels, books and comics; many web novels have no cover.

- **Unlicensed covers removed at the source**: `tools/strip-unlicensed-covers.cjs` blanks FreeWebNovel and Jarir URLs in `sourceCoverUrl`, `cover` and `coverImage` of the raw parts (4,379 rows). Before, lists drawn before `uploads/lorefy-catalog-quality.js` ran still requested them. `qa/tester-data.json` and `.js` (browser preview demo only, not shipped) had 10 such links, including a test reader's avatar, now blank. Browser check: 0 requests to those hosts on the detail page, search and Explore, AR dark and EN light.
- **Generated title cover**: `modules/lorefy-cover-media.js` shows the work's generated SVG (`legalCoverOf`, a local data URL, no request) when it has no cover, instead of an empty "No cover" box. `kind:'image'` (review pictures) never gets one. `svgCover` in `uploads/files/lorefy-app.js` now wraps whole words (it split titles into single letters), uses the system font and zero letter spacing, and adds an ellipsis after three lines. Tests in `tests/cover-media.test.js`.
- **Open Library breadth pass** (`tools/import-openlibrary-popular.cjs`): new subject queries for novels (14 genres), non-fiction books (16), standalone graphic novels (4) and Arabic. The first query that finds a work decides its type; `FITS` keeps fiction out of books, and manga and numbered volumes out of comics. New works need readers (reading log >= 10 or ratings >= 5). The Arabic genre needs an Arabic-script title. Comics need a comic subject, not "superheroes" alone. Added 6,312 works in parts 211-232: 3,750 novels, 2,471 books, 91 comics. 290 Project Gutenberg links. Covers from covers.openlibrary.org (allowed host).
- Bug caught in the first run: snapshot pages carry only the query text, so every work came in as a novel. `plan()` now takes the type from `snapshot.queries`, and new fetches store it per page. The test uses the real snapshot shape.
- Rebuilt the runtime catalog (140,892 works), the search index and the Arabic enrichment. Pins `20261206-covers-v1` for `lorefy-app.js` and `lorefy-cover-media.js`/`.css`. The catalog map and summary keep their pins, as in earlier catalog refreshes. `ios:prepare` and `cap copy ios` done. Full suite green.
- **Why web novels still lack real covers**: no allowed host has them. The official Webnovel CDN and MangaUpdates covers would need a change to the production gateway `IMAGE_HOSTS` plus a rights decision; not done, owner to decide.
- Known noise: about 2 summary or workbook knock-offs in the new books. Older parts already have some ("Summary of ..."). The Arabic query found only 1 Arabic-script title with readers. Not committed; not checked on a physical iPhone.

### Follow-up: famous works, synopses, author photos, rails (2026-12-06)

Owner request: many famous novels missing, most Western author photos missing, far more works, broken synopses (mostly novels), and no cover-less work on the home or Explore rails.

- **Rails**: `tools/build-runtime-catalog.js` sets `_discoveryEligible` and `_recommendationEligible` to false when `LorefyCoverAPI.primary(record)` finds no cover the app can show (no URL, or a host outside `IMAGE_HOSTS`). `uploads/lorefy-editorial-picks.js` does the same for curated picks in the page and in the catalog worker, which now loads `lorefy-cover-api.js`. Content policy is unchanged. Such works stay in search. `homeRows` already filtered by `rawSourceCoverOf`. Browser check: 0 generated covers on Explore rails (AR and EN). The one on Home is a reader's review card in the feed, by design. Hidden by host: 18 Hindawi works and 12 Royal Road picks. Allowing those hosts is a licensing decision for the owner. Test: `tests/catalog-ranking-performance.test.js`.
- **Author photos**: `displayName` in `modules/lorefy-author-page.js` turns library names ("King, Stephen, 1947-", "Moench, Doug.") into "Stephen King". The author picker loads portraits for visible rows (IntersectionObserver). Browser check: Stephen King, Frank Herbert and Gillian Flynn load photos in AR and EN.
- **Synopses from Wikipedia**: `tools/enrich-wikipedia-synopses.cjs` (`--fetch <dir>`, resumable, most popular first; `--input <snapshot>`). It fills only missing or filler synopses for novels, books and comics. It takes the English lead, plus the Arabic lead when Wikidata links one. The article must name the author's surname and the kind of work. Each filled work gets `synopsisAttribution {source:'Wikipedia',license:'CC BY-SA 4.0',en,ar}`. The work page shows a "Wikipedia · CC BY-SA" link to the article (`.lf-story-source`). So far 5,025 works looked up and 1,156 filled (298 with Arabic). When several titles redirect to one article (a series page, or the first book), only the work named after it keeps it (`sharedArticles`; 64 removed, e.g. "Ruin and Rising" had the Shadow and Bone text). One-book series pages ("Dinosaurs Before Dark" -> Magic Tree House) can still slip through. Wikipedia rate-limits this IP (429), so the run is slow (~44 works/min). About 93k works still lack a synopsis. Re-run `--fetch` on the same dir, then `--input`, then rebuild. `catalog-sources/wikipedia-synopses.json` `applied` counts only the last run.
- **More works**: Open Library pass 2 (fiction by reading log, NYT bestsellers, biography and memoir, 11 translated-literature subjects) added 2,833 works (1,581 novels, 1,252 books) in parts 233-242. The "nonfiction" subject no longer matches /fiction/. A curated famous-title lookup added 9 more in part 243 (Yacoubian Building, Girls of Riyadh, Celestial Bodies, Brothers Karamazov, Perfume, Yellowface, The Map of Love, Kim Jiyoung, The Old Man and the Sea). 3 wrong editions were removed by hand. Catalog: 143,734 works. 158 Jarir titles lost their ", كتاب إلكتروني" suffix.
- **Still missing**: Kafka on the Shore, Man's Search for Meaning, Palace Walk, Season of Migration to the North, Children of the Alley, Cities of Salt, Men in the Sun, Azazeel, Granada. Open Library has no usable record for them (no cover or no readers).
- **No gateway cover source added**: MangaUpdates matched ~4% of web novels. Webnovel's site is behind bot protection, which is not bypassed.
- Pins `20261206-catalog-v2`: `lorefy-app.js`, `lorefy-explore-studio.js`, `lorefy-author-page.js`, `lorefy-work-experience.css`, `lorefy-editorial-picks.js`, `lorefy-catalog-loader.js`, and both catalog workers (`workerVersion`). `ios:prepare` and `cap copy ios` done. Full suite 3820/3820. Not committed; not checked on a physical iPhone.

### Wikipedia synopsis fetch: contact and backoff (2026-12-06)

- The owner approved the Lorefy support contact for the tool identity. `tools/enrich-wikipedia-synopses.cjs` now names it in its User-Agent, as Wikimedia asks of automated clients.
- getJson backs off up to 20 times (15s doubling, capped at 10 minutes, or Retry-After) and logs each retry. The snapshot is saved after every batch, so a stop loses nothing.
- Alternatives checked: the public DBpedia endpoint no longer serves abstracts. Project Gutenberg has summaries for public-domain books, but they are machine-generated, its site forbids crawling, and the catalog feed (rdf-files.tar.bz2, 127 MB) needs the owner to approve the download. Gutendex answers in about 100 seconds a page, too slow.
- Root cause of the repeated stops: not only rate limits. A batch of 50 long (percent-encoded Arabic) titles overflowed the URL limit, and Wikipedia answered 414. API queries now go by POST, and any other 4xx except 429 stops the run at once instead of retrying.

## Wikipedia synopses applied (2026-12-06)
- Fetch stopped by hand at 62,025 / 88,123 works: the last 2,000 gave only 12 synopses (least popular works have no article). The snapshot saves after every batch, so `--fetch` can resume later.
- Applied: 5,945 works filled, 23 removed (articles shared by several works), 641 skipped. 7,076 works now carry Wikipedia credit.
- Catalog, search index and Arabic enrichment rebuilt; ios:prepare and cap copy run; tests 3821/3821 pass.

## Author photos: coverage and Wikidata fallback (2026-12-06)
- Measured in the browser with `LorefyAuthorPage.info` on the 150 most popular non-Arabic and 60 most popular Arabic-script catalog authors (publishers, "Chinese Novel"-style placeholders and "لا ينطبق" left out). Before: 99/150 and 0/60 had a photo. Running six lookups at once throttles AniList, so measure with two at a time.
- `modules/lorefy-author-page.js`: when no English article matches, `wikidataPerson` searches Wikidata by the name as written (Arabic for Arabic script, through the existing `catalog-wikidata` gateway route, so no edge function change). It keeps a match only when exactly one human with that exact name is a writer (`soleWriter`, tested). It gives a Commons photo (P18), the Arabic label and description, life years and country, with no bio and no Wikipedia link. `personResult` is shared with the English path.
- `displayName` takes the romanized name in brackets ("鳥山 明 [Akira Toriyama]" -> "Akira Toriyama"). A lead image that is a signature, autograph or SVG is no longer used as the portrait.
- After: 101/150 and 4/60 photos (Ahmed Khaled Tawfik, Taha Hussein, Agatha Christie, Scott Cawthon). 9 of the 60 Arabic names are now identified, and 5 of those have no photo on Wikidata. The other 51 are mostly little-known Jarir self-help authors with no Wikidata entry. Western misses are mostly authors with no free photo (Sarah J. Maas, Tite Kubo on Wikipedia, Koyoharu Gotoge) or house pseudonyms (Erin Hunter, Daisy Meadows).
- Found: 11 works have author names stored as UTF-8 bytes read as Windows-1256 (e.g. "ه¹¸و‌‘èھ" = 幸村誠, "è€³و ¹" = 耳根); 2 more lost bytes and cannot be restored. Not fixed yet.
- Pin `lorefy-author-page.js?v=20261206-authors-v3`. ios:prepare and cap copy done; suite 3824/3824. Browser check: Taha Hussein's page shows his photo and Arabic description. Not committed; not checked on an iPhone.

## Garbled names repaired; Open Library author photos (2026-12-06)
- `tools/repair-garbled-text.cjs` (dry run by default, `--write` to apply) restores catalog strings stored as UTF-8 read as Windows-1256, including a no-break space turned into a space or trimmed off the end. It only accepts a result in CJK, kana, Hangul or Latin combining marks, so "Two Cats × Winter Man" and real Arabic stay as written. Applied: 13 strings in parts 03, 04, 05 and 08 (authors 幸村誠, 小池一夫, 支倉凍砂, きただりょうま, 新海誠, 耳根, two Russian names, and the KonoSuba 2 title). One "n وa" is lost bytes and stays. Test: `tests/repair-garbled-text.test.js`. Catalog, search index and Arabic enrichment rebuilt.
- `modules/lorefy-author-page.js`: after Wikipedia, Wikidata and AniList, `openLibraryPortrait` finds the author key through the existing `catalog-openlibrary` gateway route (search.json, same-name authors only) and loads `covers.openlibrary.org/a/olid/<key>-L.jpg?default=false`; only a photo that loads is used. covers.openlibrary.org is already an allowed image host. No edge function change.
- Coverage on the same 150 + 60 authors, two lookups at a time: 124/150 (wiki 90, AniList 17, Open Library 15, Wikidata 2) and 4/60 Arabic. Open Library has no photos for the Arabic names tried. A page can take 3-6 s to show an Open Library photo; the rest of the page shows at once.
- Pin `lorefy-author-page.js?v=20261206-authors-v4`. ios:prepare and cap copy done; suite 3826/3826. Browser check: Sarah J. Maas's page shows her Open Library photo. Not committed; not checked on an iPhone.

## Author photos load faster (2026-12-06)

- Cause of the 3-6 s wait: photo sources ran one after another, all through the `lorefy-public` gateway. Measured for Sarah J. Maas: Wikipedia 0.6 s, Wikidata ~0.8 s, AniList ~0.8 s, Open Library search 0.8 s, Open Library photo 1.6 s. The photo time is the covers.openlibrary.org redirect to archive.org (~1.5 s), not the size: M and L measured the same, so L stays.
- `info()` in `modules/lorefy-author-page.js` now starts AniList and Open Library (`otherPortrait()`) as soon as the English title lookup has no photo, alongside the Wikidata lookup. AniList still wins over Open Library. Authors whose article has a photo send no extra requests.
- Found photos are saved on the device under `lorefy.authorImages.v1` (not `lorefy.user.*`, so not synced; at most 300, oldest dropped, pure helper `keepImage`). The author page hero, Top authors row and picker show the saved photo at once; a newer photo from `info()` replaces it (`setPortrait` now swaps `src`). `lorefy-storage-budget.js` may reclaim the key when a user save runs out of space.
- Pins: `lorefy-author-page.js?v=20261206-authors-v5`, `lorefy-storage-budget.js?v=20261206-author-photos`.
- Evidence: full suite 3828/3828; iOS bundle synced; browser: Sarah J. Maas first lookup 3.9 s (one sample), reopened after reload shows the photo within 50 ms.
- Limits: one network sample from one machine; the Open Library path is still bound by its own redirect (~2.4 s from the title lookup). Not checked on a device.

## Other readers' profiles load faster (2026-12-06)

- Cause (Supabase edge logs, last 24 h, read only): the six profile projections in `getPublicProfile` (`backend/lorefy-backend.js`) answer in ~0.2 s, but the page waited for every image to be signed first, one `POST /storage/v1/object/sign/<path>` per image (avatar, banner, each custom cover): p50 0.6 s, p90 1.6 s, max 7.3 s, about 7,000 a day. Signed URLs were reused for only 60 s, so image downloads (`GET /object/sign`, p50 0.77 s) mostly missed the CDN. The project region is ap-southeast-1 while readers are in Saudi Arabia, and most requests pay a CORS preflight.
- Fixes (client only, no server change):
  - `_signStorageObject` / `_flushSignQueue`: images asked for in the same tick share one `POST /storage/v1/object/sign/<bucket>` with `{expiresIn, paths}` (the format `createSignedUrls` uses in `vendor/supabase.js`); a lone image keeps the single-object request; a denied object rejects alone.
  - `_storageMediaUrl` reuses a signed URL for up to an hour (was one minute), still ending 5 s before the token expires and still never persisted.
  - `getPublicProfile(id, {onMedia})` returns the profile without waiting for images and hands over the signed avatar, banner and custom artwork later; `modules/lorefy-public-profile.js` keeps the avatar/banner the visitor already saw until then. Other callers and the refresh path still wait (unchanged behaviour).
- Pins: `lorefy-backend.js` and `lorefy-public-profile.js` `?v=20261206-sign-batch-v1` (index.html, sw.js, tests/ui-unity, tests/reading-terminology).
- Evidence: full suite 3830/3830 (new tests in `storage-signing-cache.test.js` and `public-profile-loading.test.js`); iOS bundle synced; local preview loads the new files with no console errors.
- Limits: the batch endpoint was not exercised against the live project (the preview has no signed-in session); verify on TestFlight that profile images appear. Region move not done (production change).

## Smoother screen changes: :has() rewrites and same-frame patches (2026-12-07)

- Startup work from earlier in this pass: auth verification cache, catalog policy cache raised to 8192, bibliographic overrides and lazy `prepWork`.
- Root cause of slow tab switches (Chromium, 4x CPU throttle): CSS `:has()` rules whose target is a bare common tag (`svg`, `div`, `img`, `button`), `:nth-child` inside `:has`, or attributes that change often (`aria-label`, `.is-active`, `aria-pressed`). Each DOM change restyled the whole document: one aria-label change 22 ms, an `.is-active` toggle 19.7 ms, a node inserted into a card 47 ms.
- Rewrites, keeping the same specificity (`:not(svg)` stands in for the removed type selector; `:is([attr],#id)` keeps id weight):
  - Segmented controls: the 7 `:has(>button:nth-child(N))` rules in `styles/lorefy-ios-controls.css` are gone. `segments()` in `modules/lorefy-interface-continuity.js` sets `--ios-segments`, `--ios-segment-index` and `data-ios-thumb` from a MutationObserver (separate from `mount()`, which must stay idle). Test: `segmentState` in `tests/interface-continuity.test.js`.
  - Cover picker: class names `lf-cover-upload-row`, `lf-cover-choice-scroll` and `lf-cover-choice-grid` in `uploads/files/lorefy-app.js` replace `div:has(...)` in `styles/lorefy-work-experience.css`.
  - Share templates: `.has-image` set by `drawThumbs` (guarded when detached) replaces `:has(img)`.
  - Profile rules in `lorefy-design-system.css` and `lorefy-system.css`; local demo entry uses `data-local-demo` set in `config/lorefy-config.js`.
- `modules/lorefy-api-catalog.js`: the route warm-up for a catalog type runs at most every 10 minutes. Before, every screen change re-ran it, because the batch stays "incomplete" above `MAX_CACHE_CHARS`, and wrote about 499 KB to localStorage each time. Test in `tests/catalog-open-routing.test.js`.
- `modules/lorefy-growth-features.js`: the observer patches added nodes in the same microtask (`enhanceAddedNow`: community cards and touch targets), so the save button shows in the first frame. Before, an idle tick later restyled about 1,285 elements (375 ms at 4x).
- After the fixes: one aria-label change 0.1 ms, an insert 8.5 ms (3.4 ms with no `:has` at all).
- Warm tab switch at 4x, blocked main-thread time before → after:

  | Tab | Before | After |
  |---|---|---|
  | Library | 0.3–0.5 s | 0.1–0.2 s |
  | Home | ~1.9 s | ~0.9–1.0 s |
  | Profile | ~1.75 s | ~1.15–1.2 s |
  | Explore | ~1.3 s | ~0.63–0.7 s |

- Pins: `20261206-smooth-v1` on every touched file, in index.html, sw.js and the pin tests.
- Evidence: suite 3833/3833. iOS bundle synced. Save buttons show on 10/10 cards in the first frame. No page errors.
- Limits: measured in Chromium, not in WKWebView on an iPhone. Still costly: about 5,573 CSS rules across 72 sheets, and the many app-wide MutationObservers. Not committed; testers need a new build.

## CSS size check (2026-12-07)

- Size:
  - index.html links 67 sheets: 1.37 MB raw, 249 KB gzip.
  - About 7,730 rules and 13,000 `!important`.
  - Biggest files: `lorefy-system.css` 170 KB, `lorefy-design-system.css` 106 KB.
  - `lorefy-legal.css` is not linked from index.html.
- Parsing all sheets at startup takes only 67 ms at 4x CPU, so file size alone is not the cost. The cost is matching every element against every rule.
- First full style pass at 4x: about 450–690 ms for about 1,550 elements. With app CSS off, a full restyle is about 7 ms instead of 59 ms (unthrottled, Home).
- Main screens use only about 1,290 of the 7,800 rules. Sheets that matched nothing on Home, Explore, Library or Profile:
  - character-studio, decoration-store, work-studio, chapter-detail and reading-diary;
  - auth-flow, public-profile, review-editor, notification-center and reader-layout;
  - profile-shop and character-atlas: 2 each.
- Dead rules (a class found in no JS or HTML): at most 233 rules, about 36 KB. The static check gives false positives for classes built at runtime (`is-`+theme, `is-`+kind), so this list was not deleted.
- Fixed: the `[W]` effect in `uploads/files/lorefy-app.js` rewrote `<html lang/dir>` with the values index.html already ships. That invalidated the whole document: one restyle of about 1,514 elements, about 360 ms at 4x. Both attributes are now written only when they change. Traced in 3 runs: no HTML attribute invalidations left.
- Startup style time at 4x: now 1.7–2.0 s total. The other big pass left is content-visibility unlocking review cards (about 280 ms).
- Next idea, not done: keep the screen-only sheets in place with `media="not all"` and switch them on when their screen first opens. That keeps the cascade order and removes about 1,500 rules from the main screens.
- Suite 3833/3833; iOS bundle synced.

## Screen-only sheets switch on when needed (2026-12-07)

- 9 sheets in index.html now load with `media="not all" data-lf-when="<selectors>"`:
  - character-studio, decoration-store, chapter-detail, reading-diary, auth-flow;
  - public-profile, review-editor, notification-center, work-cinema.
- `screenSheets()` in `modules/lorefy-interface-continuity.js` (called by the bootstrap after `segments`) sets `media="all"` on a sheet once an element matching its `data-lf-when` is in the page. It checks added nodes and class changes in a MutationObserver, which runs before paint, and disconnects when every sheet is on. The links keep their place, so the cascade order is unchanged.
- Not deferred, because their rules also style the main screens or the sheet registers something:
  - reading-recap, share-studio, author-page, character-atlas and profile-shop;
  - reader-layout, whose `[data-profile-layout=reader]` rules have no class of their own;
  - work-studio (`@property --lf-veil`).
- Guard: `tests/screen-sheets.test.js`.
  - Every selector part in a deferred sheet must need a trigger token. Tokens count outside functional pseudos or inside a single-argument `:has`, or every alternative of one `:is/:where/:has` group must need one.
  - No `@property` or `@font-face` in a deferred sheet.
  - No deferred sheet may be the first to declare a shared `@layer`.
  - Checked by adding a violating rule: the test fails.
- Browser evidence:
  - Main tabs: computed styles of 2,882 elements with the sheets off vs forced on show 0 differences.
  - Work detail turns on chapter-detail and work-cinema in the first frame, then reading-diary; rating turns on review-editor; the bell turns on notification-center; the shop shortcut turns on decoration-store; signed out turns on auth-flow (screenshot fine). 0 differences on each.
  - Public profile and character studio did not open in the demo preview, so they were not checked.
- Gain (fresh browser, 4x CPU, normal cache): startup style time 0.59–0.70 s vs 0.70–0.86 s with all sheets on (3 runs each). Warm tab switches showed no measurable change: rules whose class is absent are already cheap in Blink.
- Correction to the CSS size note above: its 1.7–2.0 s startup figure was taken with the browser cache disabled; with normal cache, startup style time is about 0.6–0.85 s.
- Suite 3845/3845; iOS bundle synced, and the 9 `data-lf-when` links are in ios/App/App/public/index.html.
- Review follow-up (same day):
  - `screenSheets()` checks only the changed element on a class change (`selfOnly`). Before, a class toggle on a big container such as `.lf-app` ran `querySelector` over its whole subtree once per pending sheet.
  - Runtime test added to `tests/screen-sheets.test.js`. It uses a fake observer to check that a class change does not walk the subtree, that an added element turns the sheet on, and that the observer disconnects at the end.
  - Same-page A/B at 4x, ms blocked per warm tab switch, sheets deferred vs all on:

    | Tab | Deferred | All on |
    |---|---|---|
    | Library | 51–54 | 53–70 |
    | Profile | 518–520 | 520–522 |
    | Home | 340–342 | 349–359 |
    | Explore | 285–301 | 304–326 |

  - Work detail still turns on its two sheets in the first frame.
  - Suite 3846/3846; iOS bundle synced.

## Server and data speed audit (2026-12-07)

Read-only audit of Supabase `qsroxmltioxqozmykens` (Singapore, Postgres 17); no production change was made.

- Origin floor is about 180 ms p50 per request from Saudi Arabia (`/auth/v1/user` p50 181 ms): distance, not database work.
- Reviews RLS uses `private.can_interact_with_review(id)` (SECURITY DEFINER, not inlined, re-reads the review per row). Feed limit 30 measured 23.5 ms as authenticated; pg_stat mean 78.6 ms. Rewrite proposed, awaiting approval.
- Edge logs (24 h, one tester): the review feed set (reviews, profiles `in.(...)`, reactions) repeated 150-210 times in about 3 hours; the post feed (`community_posts` limit 60) 120 times.
- Root cause: both feeds reloaded fully on every `visibilitychange` back to visible (`uploads/files/lorefy-app.js` community effect; `modules/lorefy-community.js` install).

Client fixes (source + ios-web/public synced, not committed, no build):
- `backend/lorefy-backend.js` push asks `sync_user_state` for `select=state_version` only; a conflict retry still asks for the full row. Deployed function returns `TABLE(state_data, state_version)` (checked read-only).
- Returning to the app reuses a feed loaded under 60 s ago (realtime keeps it current); a failed load or `state.error` lets the next return retry. Test: `tests/foreground-refresh.test.js` (source-shape check, not a runtime test).
- Full suite 3849/3849 before the review follow-up; focused community/sync/foreground tests 211/211 after it.

Limit: events missed while the app was backgrounded for under 60 s appear only after the next realtime event, pull-to-refresh, or a later return.
Server proposals pending explicit approval: RLS rewrite for reviews/comments/reactions; region move nearer Saudi users; Auth connection strategy to percentage.

## Reviews RLS single check applied to production (2026-12-07)

Owner approved ("نعم") the RLS rewrite. Applied migration `reviews_rls_single_check` (file `supabase/migrations/20261207120000_reviews_rls_single_check.sql`).
- New `private.can_view_author_review(author, review_is_public)` (SECURITY DEFINER, `search_path=''`, execute to authenticated only); the reviews SELECT policy uses it on the row instead of re-reading the review by id.
- `private.can_interact_with_review` keeps its signature; its block checks are inlined instead of two nested calls. Reactions, comments and RPCs benefit unchanged.
- Before: logic equivalence over 220,990 viewer/review pairs, 0 differences. After: real-policy counts for all 490 viewers matched expected for reviews and reactions (0 mismatches); anon still sees 0 reviews.
- Speed as the most active author: feed of 100 reviews 24.4 ms -> 3.7 ms; reactions for them 78.6 ms -> 15.0 ms (EXPLAIN ANALYZE execution time, third run).
- Not changed: comments policy (still calls the two block functions per row), INSERT paths, region (about 180 ms network floor remains).

## Region move to Mumbai: database copied (2026-12-07)

Owner approved the move ("ايه نعم اعملها", +10 USD/month). New project `tutbvvpklyqtykqoacbz` (ap-south-1). Plan and scripts: `docs/region-move-mumbai.md`, `tools/region-move/`.
- Database copied with `move-database.sh` from WSL (passwords typed by the owner in `ask-passwords.ps1`). Counts match: users 496, profiles 496, reviews 451, user_state 469; 13 storage policies, 7 realtime tables, `on_auth_user_created`, 92 migrations.
- Vault `lorefy_push_webhook_secret` made inside the new database; `private.dispatch_notification_push` points at the new ref.
- Found: the new project's default privileges had granted anon/authenticated ALL on every restored table and function (anon could call `record_decoration_purchase`, `begin_account_deletion`). Fixed with `acl-from-old.sql` (exact old grants); table (265) and function (77) ACL hashes now equal the old project. The script now runs this step after every restore.
- The old project is untouched and still serves the app.
Still to do: 14 edge function secrets and Apple/Google providers (owner), storage copy (676 files), app config switch, cut-over re-copy (script fails on an already-filled database), build only on request.
Dumps with user data sit in WSL `~/lorefy-move` (mode 700): delete after cut-over.
- Edge function secrets done in the new project (2026-12-07): the old project has only 7, all set; the 6 shared ones have the same SHA256 digest as the old project, and `PUSH_WEBHOOK_SECRET` matches the new Vault secret's digest. Owner pasted the APNs key; Claude set only the non-secret ids.
- Auth in the new project now matches the old (2026-12-07): Apple on (client id `com.lorefy.app`, no OAuth secret, same as old: native ID-token sign-in), Google on (same web client id; owner pasted the client secret), email provider off, signup switches equal, Site URL and redirect `com.lorefy.app://auth/callback` (old dev entry `http://127.0.0.1:8002/` not copied). Google Cloud project "Lorefy Auth" (second Google account in the owner's browser) client "Lorefy Web" now lists both Supabase callbacks; the old one stays until the old project is retired.
- Storage copied (2026-12-07) with `ask-storage-keys.ps1` (owner pasted both service_role keys) + `copy-storage.mjs`: 676 copied, 0 failed; buckets keep private, size and type limits. Byte totals equal for custom-covers and review-media; the old profile-media had 2 more files by the check (live uploads), so the cut-over must copy again (re-runnable, upsert). `copy-storage.mjs` now sends `sb_secret_` keys in `apikey` only.

## Region move: cut-over prepared in source (2026-12-07)

- Config now points at `tutbvvpklyqtykqoacbz` (Mumbai) with its publishable key: `config/lorefy-build-public.json`,
  `config/lorefy-release.json`, `config/lorefy-runtime.js`; synced with `npm run ios:prepare` and `npx cap copy ios`.
  No native build, commit or push. App Store Connect privacy/support URLs still name the old `lorefy-public`.
- Old-host links saved in `user_state` (about 36k signed storage links, 269 cover proxy links on 2026-12-07):
  `LEGACY_SUPABASE_ORIGIN` in `backend/lorefy-backend.js` (storagePathFromUrl accepts it; `_renewStoredMediaUrls`
  re-signs such links even before expiry); `modules/lorefy-data-proxy.js` mediaUrl rebuilds any `lorefy-public/media`
  link on the current gateway, and `modules/lorefy-cover-api.js` displayUrl routes through it. Server tables hold
  storage paths only (checked: no old-host text in profiles, posts, reviews, user_custom_covers).
- `tools/region-move/move-database.sh --cutover` (and `ask-passwords.ps1 -Cutover`) for the final data copy;
  copied to WSL `~/lorefy-move`, `bash -n` clean, not run.
- Tests: `tests/stored-media-renew.test.js` (legacy case), new `tests/region-move-media-links.test.js`,
  `tests/search-gateway-resilience.test.js` fake Deno now has `env`. Full suite 3850/3850 before the new test file.
- Limits: not verified on a device; the cut-over run, storage re-copy and TestFlight build need the owner.

## Home tab redesign: Home / Community switch and discovery rails (2026-12-07)

Owner: the community page was "very ugly"; asked for competitor research (Letterboxd, Fable, AniList, StoryGraph) and
approved a mockup plus a gaming-app reference (upcoming, new releases, friends, latest reviews) "in a very different style".
- `modules/lorefy-home-rails.js` (new): a "الرئيسية | المجتمع" switch replaces the home title (h1 kept for screen
  readers; choice in `lorefy.home.view.v1`). Home view: new releases (spotlight cards over a blurred cover), trending now
  (numbered chart, three rows per swipeable column; replaced "coming soon" tickets on owner request), friends' ratings (React `lf-friend-activity` restyled as tilted photo cards), latest reviews (quote cards
  read from the rendered feed; spoiler reviews never qualify because SpoilerGate does not render their copy). Community
  view: the existing feed as rounded cards; score pill, quote bar and work strip take a rating tier colour
  (`tier()`: >=4.25 top, >=3.5 high, >=2.5 mid; colours `--ui-success`, `--ui-action`, `--ui-gold`, `--ui-danger`).
- `LorefyApiCatalog.homeRail(kind)` in `modules/lorefy-api-catalog.js`: AniList via the catalog gateway, 6 h cache in
  `lorefy.home.rails.v1`, catalog policy filter, works added to the catalog so they open normally. AniList rejects an
  explicit null date filter (400) and sometimes returns old series for `startDate_greater`; both handled.
- `styles/lorefy-home-rails.css`: view hiding, friend and community-card rules sit inside `@layer lorefy-home-cinema`,
  because that layer's `!important` rules beat any unlayered rule.
- index.html and sw.js list the new files (api-catalog version bumped, cache name v54). Tests: new
  `tests/home-rails.test.js`; `tests/catalog-bulk-import.test.js` now counts 4 policy checks. Full suite 3854/3854.
  Synced with `npm run ios:prepare` and `npx cap copy ios`. Checked in the browser preview (demo, 375x812, dark and light).
- Not done: spoiler blur in place of the gate button, special layouts for list/ranking/quote posts, English pass on a
  device, physical-device check. No build, commit or push.
- Follow-up (2026-12-07, owner: more development, fitting motion, fix errors):
  - Trending badges: `rankMoves()` in `modules/lorefy-home-rails.js` keeps the last two trending lists in
    `lorefy.home.trend-ranks.v1` and marks each row "▲n", "▼n" or "جديد" against the list before the last change
    (nothing on a first visit). Test in `tests/home-rails.test.js`.
  - Each rail has its own slot, so a late rail no longer redraws the one above; skeletons match rail heights (290/345 px).
  - Motion (animate skill): sections, friends and community cards rise 8 px over 280 ms with 50/90/120 ms stagger on
    first show or view switch; switch thumb 250 ms ease-in-out; reduced motion keeps a fade only.
  - Fixes: English "Community" label was clipped (14 px, 4 px padding in English); thumb direction now follows
    `html[dir="ltr"]` instead of `lang`. Asset versions `home-rails-v4`, sw cache v57; friend avatar now above the cover (cover is position:relative); friend score pill no longer stretched (explore-studio forced width 100%). Full suite 3855/3855.

## Android handoff (2026-12-08)

- Added `ANDROID-HANDOFF.md` at the repo root and a pointer at the top of `AGENTS.md`, so another agent (Codex) can start the Android version. No `android/` folder exists yet; the file lists the iOS-only native parts (LorefyPurchases, Apple sign-in, APNs push, AdMob ids) and their Android equivalents, the owner rules, and the pending Mumbai cut-over.
- Documentation only; no source, config or backend change.
- Skills for the next agent: copied the MIT-licensed instruction skills we use (ponytail x4, Emil Kowalski's animate/animation-performance/choreograph/gestures/review-animations/apple-design, apple-hig) into `.agents/skills/` so Codex loads them from the repo; `ANDROID-HANDOFF.md` now says to install ui-ux-pro-max (`uipro init --ai codex`) and superpowers (Codex plugin marketplace) and when to use each. Full suite 3855/3855.

## Android scaffold (2026-12-08)

- Created `android/start` from `origin/ui/apple-foundation` at `b0cd840`. Added the Capacitor Android 8.4.3 project with app ID `com.lorefy.app`. The new `npm run android:sync` prepares the shared bundle and runs Capacitor's Android sync. Installed UI/UX Pro Max and Superpowers locally.
- The Android-only plugin list leaves AdMob out until step 7 because its SDK requires an Android app ID at startup. The existing iOS plugin list still uses Capacitor's default discovery. No service settings were changed.
- Clean npm install and Android sync passed. Chrome rendered the copied sign-in screen and local demo Home in Arabic and English, both light and dark, with outbound traffic blocked. The full JavaScript suite passed 3853/3855: the base Xcode bundle lacks `launch/share/ink.webp`, and a vote migration assertion expects LF while this Windows checkout uses CRLF. The focused native auth, notification links and Home suite passed 26/26.
- The owner accepted the Android SDK license in Android Studio. The local `:app:assembleDebug` build passed using JDK 21 because the installed Android Studio includes Java 25, which Gradle 8.14.3 cannot run on. The build installed the SDK platform for API 36 from the accepted license and produced `app-debug.apk`.
- Installed and cold-launched `com.lorefy.app` on the Android API 37 emulator. Its native WebView rendered the sign-in screen and local demo Home in Arabic (RTL) and English (LTR), light and dark, for eight passing checks. The emulator was offline and the demo used local fixtures. Cleaned up the fixture and reopened the signed-out Arabic screen. No live account or integration verification, commit, push or release upload.

## Android WebView origin and links (2026-12-08)

- Android keeps its secure WebView origin `https://localhost`. The manifest now accepts the existing `com.lorefy.app://` and `lorefy://` schemes. The shared runtime validates content routes and consumes an Android launch link once per WebView session so it cannot replay after a page navigation. The OAuth callback stays with the existing auth handler. Regenerated the web bundle and mirrored only the three changed web assets into the checked-in Xcode copy.
- Read the Mumbai Auth URL Configuration dashboard. `com.lorefy.app://auth/callback` is already both the Site URL and a permitted redirect. Read-only preflights from `https://localhost` passed against Auth and the public, delete-account and decoration-purchases Edge Functions. No backend changes. `lorefy.app` and `www.lorefy.app` did not resolve during the Android App Links association-file check.
- The new regression failed before the fix and passed after it. Focused tests passed 41/41, and the local debug APK rebuilt. On the offline API 37 emulator, an OS launch link reached Library once, a warm link reached Community without reverting to Library, and the bare auth callback reached Capacitor without becoming a content route. A real provider sign-in still belongs to the following auth steps.
- Full suite: 3854/3856, with the same two base failures recorded under the scaffold above.

## Android authentication hashing (2026-12-08)

- On the installed debug APK, Android's secure `https://localhost` WebView matched a known SHA-256 test vector through `LorefyNativeSHA256` with the iOS-only plugin absent. The bundled Supabase SDK prepared Google OAuth with S256 and the existing exact app callback. No authentication code changes were needed. The focused auth and link suite passed 23/23.
- The owner completed Chrome setup and Google sign-in in the emulator. Lorefy returned to the foreground and reported an active live session. No credentials or session values were collected. Backend settings were unchanged.

## Android sign-in providers (2026-12-08)

- Android offers Google sign-in and hides Apple, whose plugin has no Android authorization implementation. Android no longer includes the Apple plugin or starts its iOS bridge. The existing Apple behavior on iOS and the web was preserved. Updated the affected cache keys and verified matching bytes in the three native web bundles.
- The provider regression failed before the fix and passed after it. The focused suite passed 53/53. Local browser checks confirmed Google visible and Apple hidden with the Android platform selected in Arabic and English, light and dark. The regular web preview still showed both providers. Rebuilt and installed the updated debug APK without clearing emulator app data. The native WebView confirmed the provider flags, removal of the Apple plugin and persistence of the owner's live Google session. No release or backend configuration change.

## Android cover delivery (2026-12-08)

- Android's `https://localhost` was being mistaken for the developer web server. The app requested `/api/media` from Capacitor, which returned HTML instead of an image. A representative AniList cover returned HTML from that route and `image/jpeg` from the existing public image gateway on the same emulator.
- Native media now uses the configured public gateway, with the original HTTPS image as fallback when the gateway is absent. The browser-only cover preview paths still use the developer server where appropriate. Two new regressions failed before the fix, then 44 focused checks passed. The updated local APK installed over the existing session. On the signed-in Home screen, 29 gateway images decoded and the network trace recorded zero requests to the local development media route. Source and native mirrors match. No server configuration or release change.

## Android closed-test preparation (2026-12-08)

- Built the unsigned Android release bundle for `com.lorefy.app` with version code `1` and version name `1.0`, matching the iOS TestFlight version. The upload keystore and signed bundle are pending owner input. Git ignores release keystores and local signing properties.
- Android omits the push plugin, hides system push controls and skips AdMob. The shop limits offers to free and Ink options and preserves already owned Apple packs. The launcher uses `launch/icons/icon-512.png`. Android sync, 78 focused tests and the local Gradle release and debug builds passed.
- Drafted Arabic and English listing copy, Data safety answers, privacy URL, and Play App Signing and closed-test steps in `docs/ANDROID-PLAY-CLOSED-TEST.md`. Verify the public privacy and deletion pages before submission. The owner is setting up a new developer account. No upload or backend change. Tester invitations are pending confirmation that the Mumbai migration is finished.

### Signed bundle

- The owner created the upload keystore outside the repository and entered the passwords in Android Studio. Built and verified the signed release with `jarsigner` and `bundletool validate`. The signed manifest confirms `com.lorefy.app`, version code `1`, version name `1.0` and target API `36`. The owner chose to defer the Play Console registration fee. Play App Signing setup and any upload are pending.

## Android platform polish (2026-12-08)

- On Android 17 / API 37, Back left the notifications sheet open. Capacitor's App plugin had no listener, and Lorefy's React tabs replace the current URL, leaving no browser history for that navigation. `backend/lorefy-native-runtime.js` now uses the visible dialog's own dismiss action, then the app's existing navigation and WebView history. Top-level Back returns to Home. Back on Home backgrounds the app and reopening resumes the same WebView.
- Android's status and gesture bar styles now follow the existing `lorefy:theme` event. Previously, the status icons stayed dark on the dark app surface. The Android 17 emulator now reports the expected icon contrast for light, dark, violet-light and teal-dark. Tested Arabic and English navigation through notification settings, work detail, Library and Community, plus the soft-keyboard Back sequence and the native edge swipe. The debug APK rebuilt and installed without clearing app data.
- Updated the entry and precache keys, verified matching source and native assets, and ignored Android Studio's local metadata. No new signed release or store upload. Physical Android device checks remain open.
- Final verification: 104 focused tests passed. The full suite passed 3,860 of 3,862 with the two existing Windows-run failures (missing `launch/share/ink.webp` in the Xcode copy and the work-vote migration line-ending assertion). On the emulator, the beta shop still showed the Ink price control, and in-app notification settings remained available. No purchase was made.

## Development tools and Android work controls

- Applied Ponytail, Graphify, RTK and UI UX Pro Max to the Android checkout. `AGENTS.md` links the workflow and `.graphifyignore` excludes generated runtimes, catalogs, archives, and database migration material. The ignored local code graph contains 4,178 nodes and 9,895 relationships and locates both the Android runtime and the shared React entry. Queried it locally and ran source checks through RTK.
- The Android emulator reported 44 × 44 touch targets for Back, Share work and Chapter notifications in the work detail header. `styles/lorefy-work-cinema.css` now uses a 48 × 48 minimum when the shell identifies Android, with the existing default for other platforms. Updated the entry and cache versions together. The debug APK built successfully, 32 focused tests passed, and all three targets measured 48 × 48 and were reachable in Arabic dark and English light at normal, compact and landscape viewport sizes. Verified exact source and native asset parity. No signed build, store upload or backend change.

## Android cold launch (2026-12-08)

- The Android system splash used a light background and the launcher icon before Lorefy's dark loading screen. The Android launch theme now uses the existing mint feather and the `#101214` background shared by the native window, WebView and HTML. `MainActivity` installs the AndroidX splash before initializing the bridge, without adding a timer.
- The new regression failed before the change. All 28 focused tests passed afterward, and the debug APK built and installed over the existing session. In an Android 17 cold-start recording taken after installation settled, the new feather was visible and the frame check found zero bright startup frames, down from 27 in the earlier recording. Lorefy reached the signed-in Arabic Home screen.

## Android emulator and Claude handoff (2026-12-11)

- On 9 December, an input timeout on the Notifications screen showed a wait in native WebView rendering on the emulator's software renderer. Switched the emulator to the host GPU and set a proportional resolution and density override. In five repeat notification/filter cycles late frames dropped from 93.33% to 9.84%, with zero new timeouts on the repeat and navigation follow-up. No app code change was needed for this emulator setup.
- The 11 December debug build check passed and the full suite repeated 3,862 of 3,864 passing tests. The Xcode asset parity and Windows SQL line-ending assertions remain open. The owner authorized publishing the Android branch source and asked Claude to continue. See [the current handoff](../../docs/ANDROID-CODEX-HANDOFF.md) for the feature and verification status, store gates, and physical-device checks.

## Claude review of the Android branch (2026-12-11)

- Reviewed Codex's `android/start` commits (`77083a7`, `a3424b9`, `50b3e09`): scaffold, platform gates for Apple sign-in, store purchases, push and AdMob, Android Back handling, media gateway fix. No signing files or secrets are tracked. Debug build compiled with JDK 21 and ran signed in on the API 37 emulator.
- `android/app/src/main/AndroidManifest.xml`: `allowBackup` set to `false` so cached reader data stays out of cloud and device-transfer backups (`tests/android-manifest.test.js`).
- New-release spotlight title rendered dark ink on the dark poster card in light, pink, dark and custom themes, on iOS too: the layered `!important` title rule in `styles/lorefy-custom-glass.css` now skips `.lf-hr-spot`. Verified on the emulator (white title). Test in `tests/custom-glass-theme.test.js`.
- Open: during the 3 to 5 second web loading screen the status bar shows dark icons on the dark loader when the saved theme is light, because the theme sets the bars before the app paints. Cosmetic; a call to `SystemBars.setStyle` in the page head did not help and was dropped.
- Open: the debug APK is 163 MB (456 MB of web assets, mostly `uploads/catalog-runtime`). Google Play limits the compressed download to 200 MB, so check the release AAB size before the closed test.
- Full suite on a fresh Windows worktree: 3,863 of 3,866; the three failures are the CRLF SQL assertion, Xcode asset parity, and a TestFlight file list that passes after `npm run ios:prepare`.

## Sign-up reading types shape suggestions and home rails (2026-12-11)

- Owner asked that suggestions, New releases and Trending follow the reading types picked at sign-up, about 90 percent, and change daily without an app update.
- New `modules/lorefy-taste-mix.js`: `saved()` reads the picked types (maps sign-up keys `مانهوا صيني` and `روايات` to catalog names) and `mix()` keeps one other work after every nine picked ones, topping up with others when too few picked works exist.
- `uploads/files/lorefy-app.js` `personalizedWorks`: ranks 600 candidates, diversifies 300, then mixes to 100. The normalized types also fix the old manhua boost, which never matched.
- `modules/lorefy-api-catalog.js` `homeRail`: one AniList query per picked Asian type (country and format filters) plus Open Library `sort=trending` for novels, books and comics (AniList has none). Cache key `lorefy.home.rails.v2` per picked-type set, six hours; a list with a failed source is shown but not kept. `modules/lorefy-home-rails.js` asks again each hour or when the picked types change.
- Bug found on the way: inside the app the WebView is also named `localhost`, so `lorefy-data-proxy.js` and `enabledProvider` treated it as the local dev preview and sent Open Library and other book lookups to `/api/catalog`, which does not exist in the app. Both now skip that route on native platforms, like the media fix.
- Verified on the API 37 emulator with an account that picked books and novels: suggestions 90 of 100, New releases 17 of 18, Trending 16 of 17. Tests in `tests/taste-mix.test.js`.

## 2026-12-11 — Explore lists from live sources (android/start, uncommitted)
- Explore type pages (Popular / Top rated / New) now come first from live sources via `LorefyApiCatalog.exploreList`: Open Library (`sort=trending|rating`, `cover_i:[1 TO *]`, `ratings_count` floor 25, 10 for comics/publishers, new = last 2 years) for novels, books and comics; AniList (TRENDING/SCORE, popularity > 2000 for top rated) for manga, manhwa, manhua, light novels. Cached 6 h (`lorefy.explore.live.v1`).
- Bundled works only appear when they have a real cover (`realCover`); Top rated keeps only works with a real rating.
- Comic publisher pages page through Open Library `publisher:"X"` (Marvel ~2,800 works) with Load more.
- Data fix: 484 Open Library print novels were labelled ويب نوفل in `uploads/lorefy-data-part17.js`, and `output/api-catalog/web-novel.json` held 500 more; relabelled رواية / emptied, generator no longer searches Open Library for web novels, old phone caches drop `ol-` web novels.
- Open: Royal Road covers need `www.royalroadcdn.com` in the gateway IMAGE_HOSTS (production deploy, owner approval). Tests: `tests/explore-live.test.js`.

## 2026-12-11 — Royal Road covers through the public gateway (deployed)
- Owner approved the server change for the next beta. `supabase/functions/lorefy-public/index.ts` adds `royalroadcdn.com` to IMAGE_HOSTS and serves Royal Road's `image/jpg` covers as `image/jpeg` (they were refused with 415). The app's `modules/lorefy-cover-api.js` allows the same host.
- Deployed the repo file to Mumbai `tutbvvpklyqtykqoacbz` (version 14) and production `qsroxmltioxqozmykens` (version 25). Before deploying, both live copies were compared with the repo; production only differed by a hard-coded baseUrl, now read from SUPABASE_URL (same address).
- Live checks on both: Royal Road cover 200 image/jpeg, Open Library cover 200, unknown host 400, AniList and Open Library catalog 200, all five public pages identical between the two projects.
- Emulator: the 11 Royal Road web novels in the editorial picks show real covers through the Mumbai gateway. The iPhone gets the app-side change only with a new TestFlight build.

## 2026-12-11 — Region move cut-over done (owner: «انقل السيرفر الان», chose «copy now and lock old saving»)
- Old project `qsroxmltioxqozmykens` is read-only for the data API: `public.lorefy_freeze_writes()` runs as PostgREST
  pre-request (`alter role authenticator set pgrst.db_pre_request`) and sets `transaction_read_only`. Old iPhone builds
  can sign in and browse, saves fail with 25006. (Role-level `default_transaction_read_only` did not work: PostgREST opens
  writes with `BEGIN READ WRITE`.) Undo is in the function comment. Storage and edge functions on the old project are not frozen.
- `ask-passwords.ps1 -Cutover` (owner reset both database passwords and pasted them): DATABASE_MOVE_OK. Mumbai = old:
  users 532, identities 535, reviews 461, user_state 503, community_posts 63, notifications 631; 7 realtime tables;
  `private.dispatch_notification_push` points at Mumbai. One Mumbai-only Google test account (made 2026-12-08) was erased.
- `ask-storage-keys.ps1`: copied 680, failed 0; file counts and byte totals equal in all three buckets. The box now ignores
  whitespace in pasted keys and says when a field is empty.
- Both `android/start` and `ui/apple-foundation` already point at Mumbai; `main` still points at the old project.
  Still open: new TestFlight build (owner), App Store Connect privacy/support URLs (old `lorefy-public` keeps serving them),
  pause the old project after a week (owner approval), delete WSL `~/lorefy-move` dumps.

## Codex overnight UI/UX pass on Home (2026-12-11)

- Codex CLI (worker) audited the app with the installed skills and wrote `docs/codex-ui-ux-audit-2026-12-11.md` (findings A1–A7, U1–U3, P1–P4, C1–C3, D1).
- Fixed on Home rails (commit df9f27f, reviewed by Claude): native button roles for discovery and review cards (A1); "See more" moves focus to the Community tab (A2); review score uses `--ui-ink` on the tier tint, 3.92:1 → 5.80:1 (A6); full tab labels at 320 px (U3); per-rail loading/error status with retry (U1); same-count refresh repaints and stale responses are dropped (P1).
- Native copies synced in d9ce1a2. Full suite: 3882/3883, only the known CRLF failure. android/start fast-forwarded locally; not pushed, no beta.
- Not verified on device: the emulator app was signed out because the cut-over removed the Mumbai-only test account. TalkBack/VoiceOver and the remaining audit items (A3–A5, A7, U2, P2–P4, C1–C3, D1) are open.

## Codex UI/UX round 2 reviewed (2026-12-11)

- Codex round 2 (see `project-memory/sessions/2026-12-11-Codex-UI-UX-Round-2.md` and the audit doc's Round 2 section): Explore tabs arrow keys, chapter focus (old `.lf-chapter-star` target no longer existed), Library and reader-library search focus after clear, bilingual post composer, inbox refresh keeps focus while loading, Home press feedback honours reduced motion, Home tab contrast during theme change, `aria-pressed` on review character choices.
- Reviewer undo: `2877ff3` drew a white box around the full-screen composer on Android; reverted forward in `de4b3c7` (CSS versions `20261211-composer-quiet-v1`, CACHE `...round2-11`).
- Emulator (signed in with a fresh test account `reader_115311` on Mumbai, created 2026-12-11): Home rails 8 + 12 + reviews, no list roles, score uses `--ui-ink`, "See more" 44 px, tabs fit; composer shows no outline. Full suite 3883/3884 (known CRLF failure). android/start fast-forwarded to 19abe2c locally; not pushed, no beta.
- Note: `apple-release-package` parity can fail after `git checkout -- uploads/arabic-enrichment/manifest.js`; rerun `npm run ios:prepare`, it is line endings only.

## 2026-12-11 — Share image redesign (Codex rounds 3–4, reviewed)

- Branch `codex/share-cards` from android/start `c527805`. Codex replaced the 12 near-identical purple share templates with six print layouts in `modules/lorefy-share-composer.js`: poster, editorial, ticket, shelf, grid, night. Old saved ids map to the nearest new one in `settings()` (aliases table). Labels now follow the content type (`kindLabel`), so a top-works card no longer says «شخصيات».
- New: author lists share as an image; the recap screen offers a month card when the local reading log has activity; year and month recaps get a per-template layout. Arabic digits use the bundled "Lorefy Digits" face.
- Mockups from Codex's image model (reference only, never shipped): `docs/share-redesign/mockups/`. Inventory and Done/Not done: `docs/share-redesign.md`.
- Round 2 stopped at Codex's usage limit with recap work uncommitted; the reviewer finished it (version bumps + two cache-key tests), commit `adc7364`.
- Reviewer fix `779b568`: `text()` shrinks a too-long single word (to 22px minimum) before splitting it mid-glyph; the Arabic grid label is mirrored to the right so it no longer collides with the count. Test: "a long single word shrinks to fit before it is split mid-word" (fails without the fix).
- Evidence: full suite 3894/3895 (only the known work-votes assertion). Android emulator, signed in as @reader_115311, rendered top-10 works, review and year recap in all six templates with real catalogue covers: `docs/share-redesign/renders/emulator-real-covers-round2-*.jpg`.
- Not verified: the native share sheet on a device, iOS, portrait/square formats with real covers on the emulator, English cards on the emulator. Weak spots left: editorial review leaves empty space under the text; the poster's supporting strip names are small.

## 2026-12-11 — Share cards redesigned from scratch (Apple style)

- Owner rejected the six print templates (poster/editorial/ticket/shelf/grid/night). `modules/lorefy-share-composer.js` now has four templates: `artwork` (blurred cover + scrim, hero layout), `light` (#f5f5f7 rows), `dark` (black cover grid), `color` (vivid cover colour, big rank numerals). Old ids alias to the nearest new one in `settings()`; designVersion `lorefy-apple-v1`.
- Layout: `rowsPlan` (two columns when rows get short), `gridPlan` (equal 2:3 covers, centred last row), `heroPlan`/`solo`, `singlePlan` (review/work centred with measured vertical offset), `recapPlan` (lead stat, stat tiles, chart, cover row; square recap has no covers and stays one page). `surface()` derives colours from the cover and keeps text contrast ≥ 4.5 (`readable`, `vivid`).
- `modules/lorefy-growth-features.js`: recap style picker now color/dark/light, default `color`.
- Tests rewritten for the new geometry: share-print-cards, share-composer, character-share-media, beta-persistence, beta-interaction-regressions; version pins in ui-unity and reading-terminology. Composer/growth `?v=20261212-apple-01`, sw CACHE `lorefy-v723-apple-01`.
- Evidence: focused share tests 110/110; full suite 3890 pass, 2 fail — the known work-votes failure and `apple-release-package` "ios-web is stale for uploads/arabic-enrichment/manifest.js", which already fails at HEAD 1fd553c (source and ios-web manifests differ in the commit), not caused by this change. Rendered on the Android emulator (debug APK, account reader_115311): story/portrait/square, Arabic and English, top/review/quote/month/year; editor shows the four templates.
- Not verified: iOS device, characters/authors lists with missing portraits, post kind visuals.

## 2026-12-12 — Gemini UI branch merged with the share cards

- Branch `merge/gemini-ui` = `codex/share-cards` (e1c24c7) + `origin/ui/community-apple-redesign` (302a020, 20 commits: Community, Home, Explore, Work detail redesign, new composer, `lorefy-work-enhancements.js`, `lorefy-explore-enhancements.js`).
- Conflicts: composer takes Gemini's version with our bilingual labels restored (submit, cancel, title, dialog label); Explore keeps our keyboard tabs plus Gemini's filter rails; versions of the six modules both sides touched are `20261212-gemini-01`, sw CACHE `lorefy-v724-gemini-ui-01`. Native copies regenerated with `ios:prepare` (Gemini had not committed its new files there).
- Security scan of the added code: no network calls, no innerHTML, only localStorage. Gemini made no SQL or edge function change.
- Open: poll votes live only in localStorage (`lorefy.community.pollVotes.v1`), so readers never see each other's votes; "only people you follow can reply" is a label the server does not enforce; the taste match percentage is a client heuristic clamped to 62–99.
- Evidence: full suite 3911/3912 (only the known work-votes assertion). Browser demo mode: Community, Explore, Work detail and the composer open without console errors. Not verified: Android/iOS, live account, light/soft themes, English.

## 2026-12-12 — Review of Gemini's UI work: fixes on top of the merge

- Work detail (`lorefy-work-enhancements.js`): quick quotes now go through `LorefyReadingDiaryCore` (the old shape was deleted by the diary's next merge); a position is required, 280 characters max, a failed write reports an error; spoiler quotes are hidden and never land on a share card. No invented rating histogram or taste match from a public rating alone; genres are compared in one language (Arabic picks vs English catalog). Endless MutationObserver repaint fixed. Keys are account-scoped: `lorefy.user.workMoods.v1`, `lorefy.user.workReread.v1`.
- Explore: a dislike needs rating 0, "Most reviewed" eyebrow, Arabic plurals, Status/Sort selects exist only when the enhancements module is missing, zero letter spacing.
- Community: spoiler text no longer leaks through reposts, shares, quotes, reply activity, trending covers, thread parts, polls or screen readers; shortened previews never cut inside `||…||`. Closing the composer keeps the whole draft. Drafts and poll votes are account-scoped (`lorefy.user.communityDrafts.v1`, `lorefy.user.pollVotes.v1`). "Reading now" uses the real library words; no demo entry or invented trending text.
- Poll creation and "only people you follow can reply" are offered in demo only: the server stores no votes and does not enforce the policy. Needs a server change and the owner's go-ahead.
- Visual: the inline spoiler chip no longer inherits the 44px square target; filter chips keep their 14px edge inset.
- Versions: the seven edited files are `20261212-gemini-02`, sw CACHE `lorefy-v725-gemini-ui-02`.
- Evidence: full suite, only the known work-votes assertion fails ("cold-launch Google callback" failed once under load, passed 3/3 alone). Browser demo at 375x812: Community, composer, Explore, taste sheet, Work detail, Library, Profile across dark, light and pink-light, Arabic and English; no new console errors (two catalog 429s from repeated reloads). Spoiler repost, draft restore, thread-only post, inline spoiler reveal and filters were exercised by hand.
- Not verified: Android/iOS, a live account, Settings (the demo route redirects to Profile), whether server push text shows raw `||…||`.
- Owner decision (2026-12-12): the review editor keeps «دس لايك» and has no "Recommend" button. Do not restore the old wording.

## 2026-12-12 — Slow loading of characters, covers and lists

- Root causes (measured): `loadCast` waited for all four character sources before showing anything (One Piece 26.8 s, Vinland Saga 21 s, Watchmen 8.6 s) and repeated the wait on every visit whose cache was not complete; Open Library serves every cover in 1-3 s whatever its size (77,732 catalog covers); an expired Home or Explore list was hidden while the new one loaded.
- `modules/lorefy-character-system.js`: `loadCast(work, {onPartial})` hands over the merged cast each time a source answers (`settleCast`); the promise result keeps its meaning. Screens asking for the same work share one set of requests (`castJobs`) and each gets its own copies. Used by the work page rail, the rate page (until the reader touches the list), Top characters, character lists, review top 4 and profile lists.
- `modules/lorefy-api-catalog.js` / `lorefy-home-rails.js`: an expired Home rail is shown at once and replaced when the new one arrives (`homeRail(kind, onFresh)`); an Explore list up to three days old is shown at once and refreshed for the next visit; catalog GETs may use the gateway's five-minute HTTP cache (`no-store` removed).
- `supabase/functions/lorefy-public/index.ts` (DEPLOYED 2026-12-12 to Mumbai tutbvvpklyqtykqoacbz, version 16, with the owner's go-ahead; verify_jwt stays false): Open Library covers are requested from the source and from wsrv.nl at the same time and the first good answer wins; images are cached on the device for 30 days instead of one. Only the public cover address leaves our server. Doing this inside the app was tried and dropped: an uncached cover got slower (6.1 s against 3.0 s for twelve).
- Evidence after: first characters in 3-98 ms, 86 of Vinland Saga in 0.1 s, One Piece page shows 1342 under 0.7 s after the page opens. Server code run locally against the real sources: twelve covers 2.5-2.9 s before, 2.1 s the first time and 0.3 s afterwards. Tests: `tests/loading-speed.test.js`, race test in `search-gateway-resilience`.
- Live check after the deploy: twelve book covers 3.5 s the first time (no better than before), then 0.3 s and 0.2 s; AniList, MangaDex, ranobedb and MyAnimeList images, the book list and AniList lists answer 200; an unapproved image host still gets 400; the five public pages are byte-identical. The function runs in the region nearest the caller (eu-central-2 in this test); the database is in ap-south-1. The old Singapore project qsroxmltioxqozmykens is still active and was not touched.
- Limits: the complete cast of a huge work still takes 20-40 s in the background (AniList page pacing and 429s). Works whose only good source is a wiki (Watchmen) still need about 5 s for the full list. The first visit to Home has no saved list to show. Not verified: Android/iOS, a live account.
- Versions: the six edited modules are `20261212-speed-01`, sw CACHE `lorefy-v726-speed-01`.

## 2026-12-12 — Freezes while works load (smooth-01)

- Owner report: the app "sticks", which is not slow loading. Profiled at 4x slower CPU: searching in Explore loads about ten thousand works, and the loader then ran the quality pass and the duplicate pass over the whole catalog in two blocks of 1194 ms and 1137 ms.
- `lorefy-catalog-loader.js`: `checkNewWorks` checks only works not seen before, in 8 ms slices with an equal gap. A work that absorbed a duplicate (`onMerge`) and the original of a newly arrived graphic edition are checked again. Title keys and search text are prepared in the same slices.
- `lorefy-catalog-identity.js`: title keys are kept per work (the 8192-entry text cache is smaller than the catalog); author and cover comparisons are remembered. `lorefy-comics-taxonomy.js`: graphic edition years now persist between batches.
- `lorefy-api-catalog.js` `saveCache` writes the cache as text once instead of three times. Explore tests the search text before the slower content rules.
- `lorefy-page-refresh.js`: the touch listener that can cancel a swipe exists only while a page is at its top.
- Check: old and new code gave identical works, order and aliases over all 243 parts (141,182 works), in two loading orders. At 4x CPU the longest frame was 206 ms searching "one piece" and 562 ms searching "berserk" (the duplicate pass is still one block, 438 ms there). Old and new code side by side at full computer speed, total blocked time per search: 5098 -> 672, 5069 -> 208, 3392 -> 283 ms. Scroll and pull-to-refresh were tried with emulated touch.
- Not checked: a real iPhone or Android phone, or a signed-in account with a large library.

## 2026-12-13: blocked sign-in navigation, carried over from the Codex workspace

- `auth/lorefy-auth.js` (`auth-01`, cache `lorefy-v748-auth-01`): on the web, if the Google or Apple page does not open within 10 seconds, the buttons work again and a clear message appears (AR and EN). Native apps are unaffected.
- `AGENTS.md`, the region-move guide and the system notes now name Mumbai as the active project.
- Local iPhone copies were regenerated: five untracked generated files were stale after the pull and failed the bundle sync test.
- Check: full suite 3957 of 3958 before regenerating; the one failure (bundle sync) passed afterwards in a focused run.
- Not checked: a real Google or Apple sign-in, or the visitor profile between two real accounts.

## 2026-12-13: motion on every section

- New `modules/lorefy-alive.js` (`alive-01`, cache `lorefy-v749-alive-01`), on top of the springs in `lorefy-interface-continuity.js`. Controls sink on touch and spring back, big cards lean toward the finger, items arrive one by one on first view, rows step back at their edges, bars fill, profile numbers count up, covers fade in, tab icons make their own gesture, and a spark marks a like, save, follow, vote or pin that turned on. Nothing loops. All of it is off with reduced motion (system or app setting).
- Idea from the owner's link (designbookmark.com/motion); no code was copied and no library was added.
- `lorefy-home-rails.js`: the release counter no longer rewrites an unchanged label. That write restyled the whole page (`:has` rules on the app root) and cost 80 to 100 ms at 4x CPU.
- Row cards scale from their leading edge, and a row's snapping is off while one of its cards is held; otherwise the row rested 14 px off or crept under the finger.
- Check: emulated phone, demo data, 4x CPU, module on and off. Longest frame is normally 17 ms on home, discover, profile, community and detail in both; single frames of 50 to 83 ms appeared in some runs, and up to 50 ms in some runs without the module. A library of 133 works scrolled at 17 ms. Arabic and English, dark and light, reduced motion, back, quick tab changes, store, settings and author page were tried.
- Not checked: a real iPhone or Android phone. Look first at row snapping while a card is held.
- Second pass, same version: a new light, dark or color theme opens as a circle from the finger (View Transitions; `lorefy-app.js` is now `alive-01` and wraps its one appearance setter; older iPhones switch at once as before). Rating feathers hop up to the chosen value, a field gives a small pulse on focus, and replies, polls, characters, the review editor, reading status, share, edit profile, appearance, settings and empty pages arrive item by item. Saving a post also sparks.
- Check: those pages opened on an emulated phone with nothing left hidden. Theme switch at 4x CPU: longest frame about 270 ms, about 180 ms before. Opening replies takes 850 to 1030 ms at 4x CPU with or without this module (older cost, not touched).
- Not checked: the reader profile's library rail (no data for it in the demo).
- Third pass, same version, after looking at 60fps.design, transitions.dev, interfaces.rauno.me, designspells.com and Apple's motion guidance (few strong moments, not more motion on frequent actions): feathers drift down when one work is marked finished right after a touch (never on reload or sync); the work page artwork scrolls slower than the page (CSS scroll timeline, vertical only, still where unsupported); the bell swings when the unread count is higher than the last ring; a button's new label comes into focus.
- Idea not started: haptics. It needs a native plugin (`@capacitor/haptics`) and a new build, so it needs the owner's yes.
- Not checked: the bell with real notifications (the badge was simulated).
- Fourth pass, same version (the owner said yes to preparing haptics, without a build or upload): `@capacitor/haptics` 8.0.2 is installed and registered for iOS and Android. `LorefyAlive.runtime.buzz(kind)` is the one place that uses it: light for a like, save, follow, switch, rating, chapter marked read and library reordering; success when a work is finished; error with an error message. It does nothing in the web and in builds without the plugin. A switch beside "Reduce motion" (`lorefy.ui.haptics.v1`, shown only in the phone apps) turns it off; reduced motion no longer silences it. The old web vibration in `lorefy-library-studio.js` is gone.
- Each button symbol now has a gesture that fits its meaning, matched on the Lucide name (`data-icon` on React icons, the class on the others). Chapters just marked as read turn over in order, the progress bar and the reading dial move to their new value, short messages drop in (an error shakes), and the books of the empty library fan out.
- `ios/App/App/capacitor.config.json` now lists `HapticsPlugin`. Until this is committed, the documented `git checkout HEAD --` step removes that line; add it again (a test checks it).
- Check: emulated phone with a stand-in plugin; normal and reduced motion. Thirteen pages opened with nothing left hidden; scrolling at 4x CPU stayed at 17 to 33 ms with and without the module.
- Not checked: real vibration, and a native build with the new plugin.
- Fifth pass, same version (the owner asked for sound on posting, rating and adding to the library, and more motion): new `modules/lorefy-sound.js` draws seven short sounds with Web Audio, no files: one rising note per feather, a book on a shelf, a sent feather, a page, a like, a finished work and a low error. `runtime.feel(touch, sound, step)` replaces `buzz`. Own switch "App sounds" (`lorefy.ui.sounds.v1`). Audio is prepared on the first tap, rests after 2 s, and asks for the `ambient` session so it mixes with music and follows the iPhone silent switch.
- New motion: the cover of an added work flies to the library tab and lands with the sound (on the work page, where the tab is hidden, the poster lands instead); a feather leaves the hand when a post or review is published; dragging the rating gives a note, a tap and a hop per feather; a hidden spoiler opens as a circle from the finger.
- Sources read: userinterface.wiki (sounds), Apple's "Playing audio", Material sound, 60fps.design, emilkowal.ski. Shared rule: few, short, quiet, with an off switch, never the only signal. No code or audio was copied.
- Check: emulated phone, normal and reduced motion; peak level of every sound under 0.3 of full scale; thirteen pages with nothing left hidden. Saving a work to the library blocks one frame for about 550 to 600 ms at 4x CPU without these modules and 630 to 670 ms with them (older cost, not touched). The first tap costs about 50 ms once at 4x CPU to prepare audio.
- Not checked: how the sounds feel by ear, sound and the silent switch on a real iPhone or Android phone, publishing from a signed-in account.

## 2026-12-13: saving a work to the library no longer blocks for half a second

- Cause 1: `.lf-library-cinema:has(.is-wood-view) > *` in `lorefy-shelves.css`. A `:has()` rule that ends in `*` made changes on any page restyle the whole page (five times during one save, now once). The library view now sets `data-wood` on the page instead. Three smaller `:has()` rules (empty shelf press, resume button) were rewritten the same way. A test forbids `:has(...) *` in `styles/`.
- Cause 2: Explore worked out its suggestions before the sheet could close. `lorefy-explore-studio.js` now reads the library and the ranking through `React.useDeferredValue`, so the sheet closes first.
- Check, emulated phone at 4x CPU, saving from Explore: longest frame 600 to 667 ms before, 300 to 333 ms after. Suggestions after a save equal those of a fresh load. Library layout identical in wood, grid and shelf views, full and empty, and the work page buttons identical at 0, 112 and 384 chapters.
- What remains is the sheet leaving and the page behind it becoming usable again (`inert`).
- Not checked: a real phone, or a signed-in account with a big library.

## 2026-12-13: one design across the whole app (local, not pushed)

- Scope: every reachable screen, sheet, field and button was opened by a script (509 Arabic taps, 414 English) and photographed in dark, light and pink, plus 320px width.
- Shared rules live at the end of `styles/lorefy-ios-controls.css` in `@layer lorefy-reset` (important rules in an early layer win): page and sheet heads, close side, buttons, search fields, segmented controls, switches, empty states, settings icon tiles, filled-button colour, small-tap areas, text direction.
- Ratings are feathers everywhere; star, thumb and arrow characters are gone from the UI modules. Unearned feathers are faint in every theme.
- Broken things fixed: review options button was under the reader avatar in Arabic (physical `right`), classics collection was empty, review detail classes were shifted by the options button, row arrows pointed the wrong way in English (`ChevronNext`), English review date missed its style, Arabic review text lost its punctuation side in English, six untranslated phrases, two unnamed buttons.
- Left on purpose: «دس لايك» wording, share images, recap and decoration store art, ranking marks, source name on metadata-only works.
- Cache `lorefy-v750-unity-01`, assets `20261213-unity-01`. Test: `tests/one-system-design.test.js`. Full suite 3973 pass.
- Gold text now uses `--ui-gold`, which is readable in tinted dark themes too (checked: lagoon dark, olive light, a custom dark colour).
- Not checked: a real phone, a signed-in account with a big library, and the remaining colour themes.

## 2026-12-13: rating feather, one shape and one colour per theme

- The feather is drawn once in `index.html` (`lookup('Feather')` paths replaced in place); `modules/lorefy-alive.js` `FEATHER` repeats only the vane. `tests/rating-feather.test.js` keeps them equal.
- Ratings use `--ui-rating` everywhere: gold in the classic dark/light themes, the accent in preset and custom themes. Scores printed on covers use the new `--ui-rating-art` (light shade, readable on the dark chip). `--lf-gold-*` / `--ui-gold` stay for spoilers, dislike and ranks.
- Earned feathers are solid, unearned ones a faint outline; the rule is at the end of `styles/lorefy-ios-controls.css`.
- The review publish button now uses the same fill as the other primary buttons. Home quote scores got the feather.
- Local only: not committed, pushed or built; not checked on a real phone.

## 2026-12-14: six living Studio packs (Gemini art, local only)

- Owner's request: more Ink packs like the last batch, made with Gemini, three cute and three winter, motion first.
- `mochi-cat`, `berry-bear`, `bubble-axolotl`, `snow-penguin`, `frost-stag`, `snow-village`; 600 Ink, all five parts. Listed before the older Studio packs.
- Art: Gemini painted on flat green: an empty ring, each character alone in two aligned poses, an emblem and a corner. Keyed to
  `launch/decorations/studio/<art>-{back,cast,emblem,corner}.webp`. `cast` is a sheet: one row per character, pose A then pose B.
- Motion: `cast[].act` in `modules/lorefy-decoration-studio.js` (greet, peek, nap, doze, blink, swim, slide); `SCENES` adds cup steam,
  antler light, chimney smoke and lit windows; `trip` sends a character across the profile effect every 18 s.
- Price list: `supabase/migrations/20261213120000_studio_living_packs.sql` is NOT applied. Until it is, the live server refuses to sell the six ids.
- Pins `20261214-living-01`, cache `lorefy-v752-living-01`. Not tried on a real phone.

## 2026-12-14: Discord-style decoration packs

- `modules/lorefy-live-studio.js` (new) holds eight drawn packs: garden, patchwork, dawn and dusk were redrawn from zero (same ids, still free), and frog-hat, baby-dragon, mushroom-elf and space-cat are new (600 Ink). Each has a 16-picture character sheet, moving parts and a 3 x 3 kit in `launch/decorations/live/`, and all five parts (frame, page, effect, nameplate, theme).
- The kitten, bear, axolotl, penguin and fox of the earlier living packs now act through 16 drawn pictures (`launch/decorations/studio/*-play.webp`); the stag has only code motion.
- The old elf and crochet code and their four atlases were deleted. `lorefy-crafted-motion.js` now serves witch, moon, ink and theatre only.
- Art: Gemini and Antigravity drew the first five packs; ChatGPT drew dragon, mushroom, space cat and the five sheets after their quota ran out.
- `20261213120000_studio_living_packs.sql` was extended and is NOT applied: until it is, the four new packs cannot be bought and visitors do not see the effect, nameplate and theme of the redrawn free packs.
- The "new" badge moved from the picture to the price row, because characters sit in every corner of the picture.

## 2026-12-14 Ink prices for the fourteen drawn packs, every older frame removed (local, not committed)

- Owner's request: these frames are bought with Ink at different prices, and all old frames go.
- The store sells only the fourteen packs of `modules/lorefy-decoration-studio.js` (300 to 900 Ink). `crafted-garden`, `crafted-patchwork`, `crafted-dawn` and `crafted-dusk` were free and are sold now.
- Removed: the six older Studio packs, crafted objects, Halloween, elven, atelier, the twelve `original-*`, pfpvibes and the first three, with their art, renderers, App Store purchase screen code, QA pages and tests. A saved old id normalizes to nothing, so the profile simply has no frame.
- Kept: `LorefyPurchases.swift`, the `decoration-purchases` function and the purchase tables.
- Applied in Mumbai as `supabase/migrations/20261214053524_studio_ink_packs.sql`. Verified all fourteen prices and seven existing wearers with no balance changes.
- Read-only check on both projects: nobody had bought an old pack with money; on Mumbai nobody had bought one with Ink.
- Store columns now follow the store width (`@container lf-store`), so a phone preview in a wide window keeps two columns and the New badge no longer covers the price. Cache `lorefy-v755-ink-02`.

## 2026-12-14: full profile picture

- The owner asked for a long screenshot of the whole profile (shelf, characters, authors), since the phone screenshot holds one screen only.
- `modules/lorefy-profile-shot.js`: a camera button beside Edit profile copies the live page into a hidden frame at full height, writes the phone-sized styles and every picture into one SVG, paints it on a canvas (under 16 million pixels for iPhone) and shows a preview with save and share. Controls, unfinished steps and empty sections are left out; sideways lists wrap into rows; the page frame is redrawn at full height from `data-frame-art`.
- Own profile only. Checked in Chromium: three layouts, light and dark, Arabic and English, 320 to 430 wide. Not checked on WebKit or a real iPhone.
- Cache `lorefy-v756-shot-01`, test `tests/profile-shot.test.js`.
- Same day, owner's follow-up: Edit profile and the camera now sit in one `.lf-profile-actions` group that wraps together, and the preview lets the reader choose the size: full, free, 9:16, 4:5, 1:1, or any edge pulled by hand, with the pixel size shown. Saving and sharing use the chosen part. Cache `lorefy-v757-shot-02`.
- Tried on the Android emulator with @reader_115311 (local debug build, three favourites added for the check). Fixed there: `canvas.toBlob` waits for an idle moment and took 13 s, `toDataURL` takes 1 to 1.5 s on an empty profile; `touch-action` had to sit in `@layer lorefy-export` or the page stole the finger drag; the lift position counts; weekly challenges, the Premium row and an empty favourites heading are left out. Save (Documents/Lorefy), share sheet and the back button work. Cache `lorefy-v764-shot-09`.
- Share cards waited 4 s per picture on the Android emulator for the same reason (`toBlob`). `LorefyShareComposer.pngFile` now makes every exported PNG, the profile picture included. Cache `lorefy-v765-shot-10`.
- Sounds: the owner wants the code-made sounds replaced with ElevenLabs effects. Their plan is Free, and the ElevenLabs terms (9 October 2026, section 1c and the sound effects exhibit) allow only non-commercial use on it, so nothing was generated. Waiting for the owner's choice.
- App sounds: the owner chose free files over an ElevenLabs plan. Seven CC0 sounds by Kenney (uploaded by the author at opengameart.org) are in `assets/sounds` with their licence; `modules/lorefy-sound.js` plays them and the code-drawn sounds are gone. Rating steps are one file at five pitches. A sound that is more than 400 ms late stays silent. Cache `lorefy-v766-kenney-01`.

## 2026-12-14: share frames picked by the owner

- The owner picked 27 Gemini designs and asked to apply them as they are. They live in `modules/lorefy-share-frames.js`: 15 for rankings and lists, 9 for reviews and works, 3 for the recap. The composer offers them first and keeps the four older templates at the end.
- Frames are drawn in their own small units and mirrored for Arabic. A story fills the screen; portrait and square show the same frame as a card. Colours other than the printed ones repaint the same layout.
- Each kind of picture remembers its own frame (`frames` in the saved share preferences). An older saved template no longer hides the new frames.
- Review pictures now carry the author line. The recap picture also carries hours, streak and taste, and its year no longer prints as "2,026".
- The barcode in the ticket frame is decoration. The Lorefy feather replaces the Wallet logo and the sparkle of the originals; the share buttons drawn inside one original were left out.
- Cache `lorefy-v767-frames-01`. Test: `tests/share-frames.test.js`.
## 2026-12-18 — Beta tester fixes from Discord (android beta + مشاكل rooms)
- Reader profiles and the review page now call `LorefyCatalogLoader.loadWorks` for works the device has not loaded (favorites vanished for visitors; reviews showed no work).
- Favorites editor: keeps instant saving (older pinned decision), button now «تم», adds «إزالة العمل المحدد من المفضلة», lists the reader's own library first, redraws (debounced) as catalog parts arrive.
- Story fade selector fixed: `data-expanded` is on `.lf-story-copy`, not `.lf-work-story`.
- Explore genre chips add/remove genres; chosen genres now narrow (AND) in `matchesFilters`.
- Chapters: tapping the last read chapter unmarks it (`updateReading` accepts 0); works without a chapter count can record progress.
- Rating-only reviews (stored txt «—») no longer show a lone dash in the card or the review page.
- Google OAuth: the pending marker survives the 1s dismissal cancel, so a late Android callback still signs in.
- Versions `?v=20261218-beta-fixes-01`, CACHE `lorefy-v774-beta-fixes-01` (rebased onto the Dec 14 interface work). Full suite 3922/3922.
- Not done (need a phone): list edit, Premium exit, top-characters freeze, author-page back, light-theme review card colors, two-device merge toast.

## 2026-12-18 — Beta fixes, part 2 (phone-only items)
- Premium sheet: role=dialog + aria-modal and a 44px close button labelled إغلاق/Close, so Android Back closes it (Kung was stuck).
- Character cast cache (`lorefy.characterCastCache.v20`, ~800 KB) is now parsed once per stored text instead of once per work; the top-characters search froze on slow phones (i.fp1).
- Back from a work opened on an author page returns to that author (`LorefyAuthorPage.returnFromWork`, called by the work page back button).
- Reader profile reviews keep the viewer's theme tokens when the owner's theme is the opposite (dark text on a dark owner profile).
- List edit opened fine in the preview; the 2-item list animation, the instant-notification button animation and the two-device message were not reproduced and need the testers' videos.
- Versions `?v=20261218-beta-fixes-02` for author-page, character-system, public-profile and lorefy-app; CACHE `lorefy-v775-beta-fixes-02`. Full suite 3925/3925.

## 2026-12-18 part 3: beta fixes round three (uncommitted until the owner says yes)
- Reader Activity tab: a review card on a profile with the opposite theme now takes the viewer's ink and surface (`LorefyPublicAppearance.viewerStyle`, used by profile-sections and public-profile).
- Library flow view with two works: the small-grid centering rules no longer apply to `.is-flow-view`, so each cover can reach the centre with depth.
- Notification settings: switches open on the last saved values, slide only after a tap (`is-ready`), and no longer dim while saving.
- Pins `20261218-beta-fixes-03`, CACHE `lorefy-v776-beta-fixes-03`. Full suite 3927/3927.
- 2026-12-18 part 4: own profile tabs. On a first open the Favorites title got its class a frame after the tabs bar was placed, so the bar landed under it (Kung's video). The bar now follows the metrics row (`barSpot`), and a changed own-profile header is fixed in the observer itself, before the next paint. Pin `20261218-beta-fixes-04`, CACHE `lorefy-v777-beta-fixes-04`. Two-device banner ("تعذر دمج تعديل") is a real stuck loop: retry repeats the same conflict; left for the owner's decision.
- 2026-12-18 part 5: two-device sync no longer stops. On `state_conflict` with an overlapping key, `_pushState` merges base/local/remote per entry (maps by key, lists by `id`/`workId`), this device winning only where the same entry or a plain value changed on both; the merged value is written back locally and announced with `lorefy:stored-state`. The «تعذر دمج» banner and `LOREFY_STATE_CONFLICT` are gone. Three Days of Happiness: MAL 126479 (the 2013 novel) was typed manga and merged into the manga; `TYPE_FIXES` in catalog-identity corrects it, and the MangaDex copy is aliased to MAL 100448. Pin `20261218-beta-fixes-05` (backend, ui-runtime, catalog-identity, catalog-aliases, catalog-loader, both workers), CACHE `lorefy-v778-beta-fixes-05`.
- 2026-12-18 part 6: Edit profile appearance tab. Theme, layout, reduce motion, sounds and haptics previewed and saved at once, so Cancel kept them (Kung's video). `LorefyInterfaceSettings` now takes `keep`; with it, unmounting without a successful profile save restores the values from when the sheet opened. The save path sets `editor.saved=true` before `close()`. The Settings page still saves at once. Pins `20261218-beta-fixes-06` (interface-settings, lorefy-app), CACHE `lorefy-v779-beta-fixes-06`.
