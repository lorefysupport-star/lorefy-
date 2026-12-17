# Handoff: Android version of Lorefy (2026-12-08)

**Start with [the Build 41 handoff](CLAUDE-HANDOFF.md).** The owner rules below still apply. Android uses com.lorefy.reader on android/start.

**Historical handoff (2026-12-11)** See [Codex → Claude](docs/ANDROID-CODEX-HANDOFF.md) for the implemented Android build, test results, and next steps. The sections below preserve the original Android brief and owner rules. Read `AGENTS.md`, `PROJECT_MAP.md` and `project-memory/13-Project-Story.md` before changing the project.

## Branch (decided by the owner, 2026-12-08)

Same repository, separate branch. Continue from the existing `android/start` branch. It was
created from `ui/apple-foundation` at `b0cd840`. Push only to `android/start`, after the owner says yes. Never push to
`ui/apple-foundation` or `main`: the iOS work continues there and the two branches are merged later.
Keep shared source changes (`modules/`, `styles/`, `index.html`, ...) small and only where Android
needs them, so the later merge stays easy.

## Who you work for

- The owner is non-technical. **Reply in Arabic**, in very simple words, one step at a time.
  Say clearly when nothing is needed from them, and open pages for them instead of describing them.
- Never ask for, type, generate or repeat passwords, keys, tokens or verification codes, even if
  the owner offers them. The owner enters secrets themselves (Play Console, Firebase, Supabase,
  AdMob, signing keystore).
- Commit or push only after the owner says yes. One commit per issue.
- No store upload (Google Play or App Store), no EAS build/submit, no TestFlight action, and no
  release signing without an explicit request. Local debug builds and `npx cap add android` are fine.
- Paying invoices, accepting terms and creating accounts are the owner's job.

## Skills: install them first, then use them on every task

The previous agent worked with these skills. Use the same ones.

**Already in this repo (nothing to install):** `.agents/skills/` holds ponytail, ponytail-review,
ponytail-audit, ponytail-debt, animate, animation-performance, choreograph, gestures,
review-animations, apple-design and apple-hig. Codex loads them automatically when it runs in
this repository (see `.agents/skills/README.md`). If a skill does not show up, restart Codex.

**Install these yourself once:**

1. **ui-ux-pro-max** (with its sub-skills ui-styling, design-system, brand, design, banner-design,
   slides). From the repo root: `npm install -g ui-ux-pro-max-cli`, then `uipro init --ai codex`.
   It needs Python 3 for its search scripts. Source:
   https://github.com/nextlevelbuilder/ui-ux-pro-max-skill
2. **superpowers** (systematic-debugging, test-driven-development, verification-before-completion,
   writing-plans, brainstorming and more). In Codex: Plugins, then install "Superpowers" from the
   official marketplace. Source: https://github.com/obra/superpowers

Installing these is the agent's own setup and needs no owner approval. If an install fails, tell
the owner in one simple Arabic sentence and continue with the skills you have.

**When to use them (the owner's standing rule, without being asked):**

- Any coding task: `ponytail` (smallest complete change). After a non-trivial change and before
  reporting done: `ponytail-review` on that change. Whole-repo audits: `ponytail-audit`.
- Any bug or failing test: superpowers `systematic-debugging` first. Before saying something
  works: `verification-before-completion`.
- Any UI work (screens, components, layout, color, accessibility): `ui-ux-pro-max` first; add
  `ui-styling` and `design-system` for tokens and styling.
- Motion, springs, gestures, sheets: `animate`, `gestures`, `choreograph`, `animation-performance`,
  `review-animations` and `apple-design`. Keep the app's look on Android: same tokens, same motion,
  with Android behaviour where it matters (back button, system bars).
- `apple-hig` is for Apple-style design reviews; on Android, use it only to keep the shared look.

Graphify now indexes local Android development sources. The team workflow is in `AGENTS.md`.
Not needed for Android: using-xtool (iOS), Expo/EAS skills
(this is not an Expo app) and the marketing skills.

## What the app is

Lorefy is an Arabic-first (Arabic and English) reading tracker for manga, manhwa, comics and
novels. The app is HTML/CSS/JS with vendored React (`uploads/files/lorefy-app.js`, minified)
plus vanilla modules in `modules/` that decorate the React DOM. Capacitor 8 wraps it.

- iOS shell: `ios/` (UIKit + Swift plugins). Build 39 is on TestFlight.
- Branch: `ui/apple-foundation` (pushed). Full test suite: `npm test` (3855 passing on 2026-12-07).
- Web runtime copy for native: `npm run ios:prepare` builds `ios-web/` from source.
  `capacitor.config.json` uses `webDir: "ios-web"`, so Android can share it.
- Fix source files (`modules/`, `styles/`, `backend/`, `auth/`, `index.html`, `sw.js`) first, then
  regenerate the copies. Never edit `ios-web/` or `ios/App/App/public/` by hand.
- `archives/` and `build34/` are frozen. Keep zero letter spacing, the system font, the app palette
  and the `--ui-*` tokens.
- When `index.html` changes a versioned js/css, `sw.js` must precache the same version and its
  CACHE name must be bumped (`tests/version-consistency`).

## Backend status (important)

- Supabase. Old production project: `qsroxmltioxqozmykens`. A move to a new Mumbai project
  `tutbvvpklyqtykqoacbz` is prepared: the config on this branch already points to Mumbai.
- The final cut-over (owner passwords/keys, copying storage, updating store URLs) has **not**
  happened yet. Do not change backend config, run migrations, seed users or deploy functions
  without the owner's go-ahead for that exact change. Read-only SQL and logs are fine.
- Never replay migrations or seed demo users into production. Do not enable the email provider.

## Android: starting state on 2026-12-08

At handoff there was no `android/` folder and `@capacitor/android` 8.4.3 was in the npm
overrides only. The Android project now exists on `android/start`.

## Android: work list, in order

1. **Scaffold.** `npm install --save-dev @capacitor/android@8.4.3`, `npm run ios:prepare`,
   `npx cap add android`, `npx cap sync android`. Add an `android:sync` npm script
   (`npm run ios:prepare && npx cap sync android`). Do not reuse `ios:sync`: its extra tools
   (`patch-apple-sign-in`, `align-native-capacitor`, `fix-capacitor-spm-paths`) are iOS-only.
   App id is `com.lorefy.app`. Check the app runs in an emulator in Arabic and English, light and dark.
2. **WebView origin.** Android serves the app from `https://localhost` (`androidScheme`), iOS from
   `capacitor://localhost`. Check auth redirects, deep links (`@capacitor/app` URL open) and any
   origin allow-lists in `supabase/functions/` and the Supabase auth redirect settings. Adding a
   redirect URL in Supabase is a production change: ask the owner first.
3. **Auth hashing.** `backend/lorefy-native-crypto.js` uses the iOS plugin `LorefyAuthCrypto` if
   present, otherwise `crypto.subtle`. On Android (`https` origin) `crypto.subtle` works, so no
   Android plugin is needed. Verify sign-in once.
4. **Sign in.** Apple sign-in uses `@capacitor-community/apple-sign-in` (iOS only, see
   `tools/patch-apple-sign-in.mjs`). Google uses `signInWithOAuth` (provider `google`). On Android,
   make Apple fall back to the web OAuth flow or hide it, and confirm Google works.
5. **Purchases.** `modules/lorefy-decoration-billing.js` calls the iOS plugin `LorefyPurchases`
   (`ios/App/App/LorefyPurchases.swift`: `products`, `purchase`, `restore`, `pending`, `finish`,
   StoreKit). Android needs a Kotlin plugin with the same JS name and methods on Google Play
   Billing. Server verification in `supabase/functions/decoration-purchases/` is App Store only;
   it needs a Google Play path. Deploying it needs the owner's go-ahead. Until then, decorations
   bought with Ink still work (no store involved).
6. **Push notifications.** `supabase/functions/dispatch-notifications/` sends APNs only. Android
   needs Firebase Cloud Messaging: a Firebase project and `google-services.json` from the owner,
   plus an FCM sender in the function. The owner creates the Firebase project and adds the server
   key as a Supabase secret themselves.
7. **Ads (Ink quest).** `modules/lorefy-ads.js` has one iOS AdMob unit id and the iOS app id is in
   `ios/App/App/Info.plist` (`GADApplicationIdentifier`). Android needs its own AdMob app id (in
   `AndroidManifest.xml`) and reward/banner unit ids from the owner; pick the unit by
   `Capacitor.getPlatform()`. The reward is confirmed server-side (`supabase/functions/admob-reward/`).
8. **Platform checks.** The code mostly checks `getPlatform() !== "web"`. Grep for iOS-only
   assumptions (safe-area insets, back gesture, status bar, keyboard) and handle the Android back
   button with `@capacitor/app` (`backButton`).
9. **Store listing** (later, only on request): icons from `launch/icons/`, privacy policy
   `privacy-policy.html`, data-safety form.

## Recent work on this branch (for context)

- Home tab redesign: Home / Community switch, fresh releases and trending rails
  (`modules/lorefy-home-rails.js`, `styles/lorefy-home-rails.css`, `tests/home-rails.test.js`).
- Ink (حبر) currency: earn by ads (+5, max 5/day), reviews (+5, max 3/day), weekly challenges
  (+50); spend on freezing a missed streak day (30) or a Studio collection (600).
  UI in `modules/lorefy-profile-shop.js` (`InkPage`).
- Less loading on resume and save; Mumbai config prepared.

## After each change

1. `npm test` (or the focused test), and check the UI in a browser or emulator.
2. Append a short note to the latest file in `project-memory/sessions/`, then
   `npm run memory:refresh` and `npm run memory:audit`.
3. Tell the owner in simple Arabic what changed and what they need to do (often nothing).
