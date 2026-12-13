# Moving Supabase from Singapore to Mumbai (2026-12-07)

**Verified on 2026-12-13** — The active release configuration and both iOS web bundles target lorefy-mumbai (tutbvvpklyqtykqoacbz). The steps below are historical. The live notification trigger already targets Mumbai. The earlier SQL file 20260830083000_push_dispatch_webhook.sql contains the legacy host. Confirm the target before restoring any database from old migrations.

Why: connection time from the owner's network is 51 ms to ap-south-1 (Mumbai) versus 169 ms to
ap-southeast-1 (Singapore, current). Supabase offers no Gulf region. "Restore to a new project" keeps
the same region, so the move is manual.

Source: `qsroxmltioxqozmykens` (Postgres 17, Pro org `lorefy`). Target: new project in `ap-south-1`
(+10 USD/month while both run).

## What moves

| Part | Size | How |
|---|---|---|
| Database incl. `auth` users and Apple/Google identities | 41 MB, 490 users (311 Apple, 182 Google) | `pg_dump` 17 / `psql` from WSL Ubuntu |
| Storage: profile-media, custom-covers, review-media | 676 files, about 92 MB | Script copies each object; buckets are private, 5/5/8 MB limits, jpeg/png/webp |
| Edge functions | 6: dispatch-notifications, apple-authorization, admob-reward, decoration-purchases, delete-account, lorefy-public | Deploy from `supabase/functions` |
| Realtime publication | 7 tables | Comes with the schema dump; check after restore |
| Vault secret `lorefy_push_webhook_secret` | 1 | Made inside the new database (never printed); owner copies it from Dashboard > Vault into function secret `PUSH_WEBHOOK_SECRET` |

## Owner-only steps (secrets are never typed by Claude)

1. Database passwords of both projects: typed by the owner into the `ask-passwords.ps1` box.
2. Edge function secrets in the new project dashboard (Edge Functions > Secrets). The old project
   has only 7 (checked 2026-12-07 by name and SHA256 digest): ADMOB_REWARDED_AD_UNITS,
   APNS_TEAM_ID (`appleTeamId` in eas.json), APNS_BUNDLE_ID (`com.lorefy.app`), APNS_ENVIRONMENT
   (`production`) — these four set in the new project, digests equal the old — plus APNS_KEY_ID,
   APNS_PRIVATE_KEY (owner, from the .p8) and PUSH_WEBHOOK_SECRET (owner, from the new Vault).
   The APPLE_* and APPLE_IAP_* names the code reads are not set in production today either, so
   Sign in with Apple token revocation and decoration purchases behave the same after the move.
   (SUPABASE_URL / ANON / SERVICE_ROLE are provided automatically.)
3. Auth > Providers in the new project: done 2026-12-07 (Apple client id only, as in the old
   project; Google client id + secret; email off; URL configuration copied).
4. Google Cloud project "Lorefy Auth", client "Lorefy Web": new callback
   `https://tutbvvpklyqtykqoacbz.supabase.co/auth/v1/callback` added next to the old one. Apple needs
   no return URL (native sign-in, no Services ID secret).
5. Service role keys for the storage copy, as env vars in your terminal.

## Code and data that name the old project

- `config/lorefy-build-public.json`, `config/lorefy-release.json`, `config/lorefy-runtime.js`
  (supabaseUrl, catalog proxy, privacy and support URLs), anon key in the build config.
- `supabase/functions/lorefy-public/index.ts` (`baseUrl`).
- DB function `private.dispatch_notification_push` posts to the old `dispatch-notifications` URL:
  update after restore.
- App Store Connect privacy and support URLs point at the old `lorefy-public`: keep the old
  function running until App Store Connect is updated.

## Scripts (`tools/region-move/`)

- `move-database.sh` (WSL, postgresql-client-17 installed 2026-12-07): dumps public, private and
  migration history (schema + data) plus `auth.users` / `auth.identities`, restores in one
  transaction with triggers off, adds `extras.sql`, creates a fresh vault push secret inside the database,
  points `private.dispatch_notification_push` at the new ref, and compares counts.
  `--rehearsal` only dumps. Connection strings are asked for hidden, never stored.
- `acl-from-old.sql`: run on the old project, prints REVOKE/GRANT lines that give the new project the
  old exact privileges. Needed because a new Supabase project's default privileges grant anon and
  authenticated everything on restored tables and functions (e.g. anon could call
  `record_decoration_purchase`). Applied 2026-12-07; table and function ACL hashes match the old project.
- `ask-passwords.ps1`: Windows box for the two database passwords; runs `move-database.sh` in WSL with
  them only in the environment (`-Full` for the first copy, `-Cutover` for the final copy, rehearsal
  otherwise). `move-database.sh --cutover` stops if the newest migration differs between the projects;
  otherwise, in one transaction, it empties `auth.users`, `auth.identities` and every public, private and
  migration-history table (CASCADE; no storage table points at `auth.users`) and loads the fresh dumps.
  Schema, grants, vault secret and functions stay as they are.
- `ask-storage-keys.ps1`: Windows box for the two service_role keys; runs `copy-storage.mjs` with them
  only in the environment and shows the last lines of the log (`%TEMP%\lorefy-storage-copy.log`).
- `extras.sql`: the 13 storage policies, the `on_auth_user_created` trigger and the 7 realtime tables.
- `copy-storage.mjs` (Node 24, no dependencies): buckets with their limits, then every file;
  re-runnable. Needs both service keys in env vars.
- Before restoring: enable `pg_net` in the new project.

## Cut-over

1. Rehearsal: full copy while the old project keeps running; test sign-in, library, feed, images,
   push, purchases against the new project with a local build of the web assets.
2. Cut-over window (under 1 hour): stop writes on the old project, then `ask-passwords.ps1 -Cutover`
   and `ask-storage-keys.ps1` (re-copies files; files deleted on the old project are not deleted on the
   new one), then a new build to TestFlight (owner-requested). The source already points at the new
   project (prepared 2026-12-07, no build made): the three config files, the new publishable key, and
   `tests/apple-release-package.test.js`.
   Saved links that name the old project keep working: `user_state` held about 36k signed storage links
   and 269 `lorefy-public/media` cover links on the old host (2026-12-07). The backend treats the old
   origin as its own (`LEGACY_SUPABASE_ORIGIN` in `backend/lorefy-backend.js`) and re-signs such avatar
   links on sign-in; `LorefyDataProxy.mediaUrl` rebuilds old-host cover links on the current gateway.
   Tests: `tests/stored-media-renew.test.js`, `tests/region-move-media-links.test.js`.
3. Keep the old project for one week as fallback, then pause it (owner approval).

Users sign in once more after the update (sessions are signed by the old project); their
accounts keep the same IDs and data.
