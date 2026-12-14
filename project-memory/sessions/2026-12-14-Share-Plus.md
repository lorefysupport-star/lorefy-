---
{
  "kind": "session", "status": "local-verified-device-pending", "date": "2026-12-14",
  "source_commit": "2161af12eb46139248366057f1dcaeefda735209", "verified_on": "2026-12-14",
  "related": ["systems/Language-Media", "systems/Community-Notifications", "systems/Profiles-Lists", "systems/Reading-Library"]
}
---
# Recap designs, comparison and community image drafts

This extends [[sessions/2026-12-14-Share-Polish]]. The [editor](../../modules/lorefy-share-composer.js) observes where the first review page stopped painting and continues the remaining text on numbered images. Prev and Next change the current image for save, share and post. Very long input is still subject to the existing 4,000 character editor limit. The per-kind preset key is derived from the account preference key. Its allowlist contains design fields only, excluding photos, item choices, text and visibility settings.

[Frames](../../modules/lorefy-share-frames.js) add Orbit, Index and four calendar seasons. The [recap picker](../../modules/lorefy-growth-features.js) reuses loaded images within a single picker. The [folder toolbar](../../modules/lorefy-profile-sections.js) exports nonempty work, character and author folders. Compare is available with at least two works or two characters. Selection is independent of the stored ordering.

The [community composer](../../modules/lorefy-community.js) receives a reduced raster copy in a poster attachment on a text post, rendered from the selected image. WebP or JPEG is limited to 24,576 data URL characters, leaving space under the [32 KiB attachment cap](../../supabase/migrations/20260920090000_community_posts.sql). Save and device share still use the PNG. Creating a draft does not publish. A user presses Publish separately. Image-only spoilers use the same reveal gate as a text spoiler. The [profile picture](../../modules/lorefy-profile-shot.js) and [older sharing surfaces](../../modules/lorefy-share-studio.js) have a post action. [Diary](../../modules/lorefy-reading-diary.js) and [author](../../modules/lorefy-author-page.js) sharing can open the editor.

## Verification

- 3,916 Node tests passed including [comparison, recap and preset coverage](../../tests/share-frames.test.js).
- [Local publication and reload](../../qa/share-community-browser.cjs) exercises folder actions, choosing pairs, saving and restoring a style, editing a draft, explicit publication, viewing a post after reload, removal, cancel and spoiler gating. The browser blocks external requests. A separate local profile check opened the full profile image in a draft and cancelled.
- [Image checks](../../qa/share-image-browser.cjs) cover four viewport configurations and a long Arabic review. [Render matrix](../../qa/share-print-matrix-browser.cjs) covers both languages, gallery frames and quick sharing. The service worker uses lorefy-v771-share-03 and the two iOS asset mirrors are synchronized.

## Limits

The local publication path uses demo storage. Real account delivery, production RPC limits and physical device share targets still need live validation. No production changes or release.

[[systems/Language-Media]] · [[systems/Community-Notifications]] · [[systems/Profiles-Lists]] · [[10-Open-Questions]] · [[13-Project-Story]] · [[14-Feature-Coverage]] · [[00-Home]]
