---
kind: session
status: partial-verification
date: 2026-12-20
source_commit: 4330576d
---
# Apple sign-in on Mumbai

Follow-up to [[2026-12-17-Mobile-Handoff]]. Owner authorized the four Sign in with Apple settings on the existing Mumbai project. No function code, signing certificate, push key, app listing or device data was changed. See docs/APPLE_RELEASE_CHECKS.md for the live checks and boundaries.

Supabase function version 14 matched supabase/functions/apple-authorization/index.ts and supabase/functions/delete-account/index.ts, including supabase/functions/_shared/apple.ts. Missing configuration no longer stops a sessionless probe. A real account round trip through backend/lorefy-backend.js and the two functions still needs a signed device. Keep appleTokenRevocationReady false until a real grant, storage and revocation are confirmed.

The live Before User Created mapping and its role permission were verified against supabase/migrations/20261215050049_lorefy_restrict_public_signups_to_oauth.sql. Apple and Google passed the hook, email and unknown providers returned 403. Only publicEmailSignupBlocked in config/lorefy-release.json was marked verified. An existing reviewer account must still be exercised separately. No public email signup was attempted.

Community follow-up. modules/lorefy-community.js now opens the safety sheet from another reader’s post or reply. modules/lorefy-product-tools.js associates the author profile with the exact post reference in the report note. The existing API deduplicates by profile and reason, not post. See docs/UGC_MODERATION_RUNBOOK.md and tests/report-studio.test.js. Local Chrome demo checks passed in Arabic and English at 375 and 430 px for the feed, thread, report sheet and mute. Production report handling and the signed-device check remain open.
