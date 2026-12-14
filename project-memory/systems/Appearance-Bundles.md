---
kind: system
status: source-reviewed
date: 2026-10-14
aliases: ["إطارات", "بنرات", "حزم", "مجانية", "ثيم", "زينة", "frame", "bundle", "theme"]
---
# المظهر والإطارات والحزم

14 December 2026 · [[sessions/2026-12-14-Feather-Ratings]] · Rating feathers and animated particles use the active rating or artwork shade. User text, imported scores and existing image files retain their original content.

[[sessions/2026-12-14-Interface-Audit]] confines [preview effects](../../styles/lorefy-decoration-store.css) to the banner and keeps the account details legible. [Demo checks](../../qa/reading-free-audit-browser.cjs) run through all fourteen current packs without spending real Ink.

2026-12-14: the store now sells only the fourteen drawn packs of
[decoration studio](../../modules/lorefy-decoration-studio.js) for 300 to 900 Ink. Every older frame, its renderer and the
App Store purchase screen code are gone, so the older entries below are history. Mumbai applied [the price migration](../../supabase/migrations/20261214053524_studio_ink_packs.sql).
Seven current wearers kept their formerly free packs through zero-cost receipts. Balances were unchanged.
The store can sort by price. Both iOS bundles include the live art and recorded sounds.

[[sessions/2026-12-11-Codex-UI-UX-Round-2]] verifies reduced-motion press feedback and selected Home tab
contrast through theme changes. The existing custom-color flow passed in both languages.

2026-12-04 store study and first store fixes: [study](../../docs/FRAME_STORE_STUDY_2026-12-04.md)
(problems, phased plan, ChatGPT concept images). Fixed in
[profile shop](../../modules/lorefy-profile-shop.js): missing beta free IDs no longer
drop the12 originals (web went14→26 packs; iOS beta still31); Saved persists in
`lorefy.user.storeWishlist.v1:<owner>` (was sessionStorage); My collection = purchased
or applied free (`lorefy.user.storeCollected.v1:<owner>`; a refunded paid pack drops out), not every free pack; only the
newest renderer batch is badged New, Halloween Seasonal; no hardcoded "13 SAR" price.
Both keys are local only (not in the cloud sync list) and cleared on sign-out by the
`lorefy.user.` prefix. Mirrored (versions superseded below). Browser-checked
in demo; not device-verified. Editing existing frame art was deferred by the owner.

2026-12-04 store redesign (owner asked for a clean store matching the app): the
[store skin](../../styles/lorefy-decoration-store.css) was rewritten on shared tokens:
circle header buttons, pill search/chips, glass segmented tabs, bordered tiles,
grouped lists, a part switch under the preview and a one-row price/Apply bar. No brand
mark; the detail header shows the pack name and Save. Free-only chip shows only when
paid offers exist. A global `.lf-app input` !important surface forces the search
input's `transparent !important`. Shop/CSS `v=20261204-store-redesign-v1`, cache
`...apple-foundation-v13` (tests pin the `lorefy-v721-public-profile-display` prefix).
Full 3710 pass; browser-checked dark/light, AR/EN at 375px. Not device-verified.
Owner found the 2-column tiles too small: phones now show one large card per row
(4:3 tile, frame up to 240px, price pill beside the name), 2 columns from 560px, 3 from
760px. CSS v=20261204-store-redesign-v2, cache v14. Feature research and a phased plan
(earned "ink" currency, achievement frames, seasonal drops, decorations on small avatars):
[ideas](../../docs/STORE_AND_APP_IDEAS_2026-12-04.md). Phase 1 (UI only, no server) built the same day:
"Try this look" pill on another reader's public profile banner (opposite the back button; only for an
offered pack, signed-in viewers) calls `open({select})`; `open` accepts only a string id of an offered
pack because it is also a click listener. Store catalog gains a featured card from `featuredStory`:
the season's collection while it runs (`SEASONS` lists only Halloween/October, labelled "until Oct 31",
no countdown and no unannounced packs), otherwise a Monday-to-Sunday rotation over offered collections
that skips the arrivals collection. Blurbs in `STORIES` describe the art only. Monthly recap lives in
the reading journey (see Reading-Library). JS/CSS v=20261204-store-phase1-v1, cache v15; 3713 pass;
browser-checked AR/EN, dark/light at 375px. Not device-verified. Ink currency and achievement frames
still wait for the owner's decisions (currency name, what ink buys, which seasons).
Phase 2, first piece (local): the shared `Av` avatar in lorefy-app.js takes `uid`; when
`LorefyProfileShop.avatarFrame(uid)` finds the signed-in reader's own frame it draws a two-colour
ring (pack accent/second) around the photo. The full frame art was tried and rejected: under 48px it
either shrinks the photo to half or spills and gets clipped by its button. Other readers stay plain
because the server returns decorations one profile at a time. Committed b4ef573.
Batch lookup APPLIED to production 2026-12-04 (owner approved) through the dashboard SQL editor, because the
Supabase connector is signed in to another account and cannot see qsroxmltioxqozmykens. Not recorded in
supabase_migrations.schema_migrations, like the other Nov-Dec migrations (remote history uses its own
timestamps and stops at 20261029). Verified: security invoker, authenticated execute only (anon/public no),
returns {} without a session. File: supabase/migrations/20261204120000_profile_frames_batch.sql
defines get_profile_frames(uuid[]) (security invoker, authenticated only, max 50 ids) that calls
get_public_profile_appearance per id, so sign-in, privacy, both-way blocks and ownership stay in one place.
Backend getProfileFrames (live only, uuid-filtered, deduped); the shop batches unknown ids per tick, asks
each id once per account, resets on account switch, and stops for the session after one failure, so the
client is safe to ship before the migration. Av redraws on lorefy:profile-frames / decoration-change.
Tests: profile-frames-sql-runtime (PGlite), profile-shop, profile-read-session. Backend/shop/app
v=20261204-profile-frames-v1, cache v17; 3719 pass.

[[sessions/2026-12-01-Neutral-Light-Palette]] replaces the teal stock
Light theme with neutral grays and white. Custom Light keeps a readable
accent without tinting the whole canvas. Segments, filter chips and the
dock reuse the common selected/action pair.

[[sessions/2026-11-13-Glass-Unity]] connects missed transient chrome to the
common glass, adds brightness-aware rims/shadows, and bounds desktop docks.
Existing user palettes, artwork and layouts remain; no native release.

[[sessions/2026-11-12-Theme-Contrast]] makes every palette, including standard
dark, replace the stable aliases used by pages and portals. Shared semantic ink
and glass-specific ink are contrast-adjusted across owned sampled surfaces.
Full3516 and browser checks preserve all three profile layouts, artwork and saved
custom colors. Cachev711; native/device acceptance remains separate.

[[sessions/2026-11-05-Profile-Compact-Repairs]] records measured follower clearance,
photo bleed beneath artwork, compact accessible metrics, adaptive favorites and
alpha fading into the real theme wash. The v697 follow-up covers populated Reader
ordering, visible icons, heading gutters and proportional side books missed by
the initial fixtures. The v698 follow-up shares owner Reader header controls,
banner geometry and four-column metrics before tabs. Fresh full3429,
header-parity108 and populated-browser156 pass; physical
device acceptance remains pending.

[[sessions/2026-11-05-Crafted-Frames-Integration]] adds the eight approved object,
expressive-elf and crochet packs to the actual shop, with lazy WebP atlases and
the shared visibility-aware scheduler. 3416 source tests and 751 browser checks
pass. After approval the eight free frame/page IDs were enabled in the installed
projection, preserving privacy, blocks and grants. Device/release gates remain.

[[sessions/2026-11-02-Halloween-Integration]] integrates the six approved Halloween
packs into the real catalog and shared renderer, with proportional toolbar-safe
crowns and independently moving parts. All three layouts:72 owner and18 visitor
fixture cases,546 browser checks,3370 full tests. The cloud projection is now
enabled in [[sessions/2026-11-03-Visitor-Profile-Polish]]; physical-device
validation and release distribution remain separate.

[[sessions/2026-11-01-Profile-Material-Continuity]] separates the profile page
base from transparent unframed sections; no more flat shelf rectangle over the
shared gradient. Eleven actual palettes across all3 layouts; no frame/artwork
or saved-color mutation. This does not certify native rendering.

[[sessions/2026-10-28-UI-Foundation-Phase-Four]] gives Settings/Customize the
shared material and named keyboard tabs, visible Color/Hex labels, inline
validation and focus retention on explicit Apply. Four library modes and three
profile layouts retained; local custom Apply/reopen checked. No frame/media
geometry, pricing, motion persistence or service permissions changed.

[[sessions/2026-10-27-Home-Library-Profile-Refinement]] completes the sequential
local presentation pass for Home/Library/three original profile layouts. Explore
stays unchanged.24 decorated-layout cases verify painted/moving page and avatar
canvas pixels without replacing saved user images; no native FPS certification.

[[sessions/2026-10-27-Home-Approved-Reference]] records approval of Explore only.
Home gets a separate sharp immersive-header pass, compact Continue and scoped
scroll-state glass.24 browser cases. Library/profile redesigns remain pending;
the approved Explore design and global material tokens were not modified.

[[sessions/2026-10-27-Glass-Depth-Typography]] supersedes flat90% material with
per-theme translucent control/sheet tokens, a visible page wash and clearer text.
112 browser cases rerun after font load, plus25 sampled pixel/contrast cases.
Opaque fallbacks retained; local-only, device and visual acceptance remain open.

[[sessions/2026-10-27-Ready-Themes-Hero-Bounds]] fixes ready-made Light/Pink
coverage missed by the earlier custom-only pass. Readable header/friend/review
ink and matching cinematic surfaces;112 fresh browser cases,cachev602. Local only.

[[sessions/2026-10-27-Profile-Custom-Glass]] connects arbitrary custom colors to
cinematic screens, sheets, character ratings, composer and navigation. Literal
aliases prevent local palette overrides/cycles. All original layouts share
Apple details.2587 tests,54 profile and16 custom-route cases; local/device pending.

[[sessions/2026-10-25-Frame-Layout-Unity]] supersedes the inconsistent new/old
header placements with shared crest/side joins and alpha-derived art anchors.
Uniform portrait budgets and gutters;306 public-profile and87 owner-demo cases,
plus9 long-name cases. Local-only; final visual/device acceptance remains open.

[[sessions/2026-10-25-Decoration-Store]] redesigns browsing, search, collection
filters, saved/owned views and animated component preview.29 offered local packs
include6 Elven,6 Atelier and17 updated classics; prices and gates unchanged.
29 previews and320/440/1024px checks; local-only, device acceptance remains open.

[[sessions/2026-10-25-Balanced-Frame-Ribbons]] corrects the hairline connector:
opaque-strand sampling,13px upper ribbons and a slightly larger toolbar-safe
ornament. Its corner follow-up joins actual side tangents with rounded curves.
234 fresh layout cases;2484 source tests. Local-only; visual approval open.

[[sessions/2026-10-25-Compact-Frame-Headers]] supersedes the oversized restored
crest with a compact above-banner slot and narrow-phone row. Moving original
side skins,234 final layout cases and2479 source tests; local-only.

[[sessions/2026-10-25-All-Frame-Restoration]] upgrades39 existing IDs with connected
PFP rigs, calibrated photo contours and moving material page rails.306 layout
cases cover all51 frames;2475 tests pass. Prices/eligibility/media unchanged.
Physical-device performance and owner visual approval remain open.

[[sessions/2026-10-25-Elven-Frame-Repairs]] fixes the six elf page materials and
PFP contour/skin seams. Four moving edges, proportional crests and separate PFP
clearance verified in36 browser cases;2468 source tests pass. Local-only.

[[sessions/2026-10-25-Elven-Local-Motion]] implements all six selected local elf
packs with cached articulated PFP parts, moving perimeter ornaments, strict demo
gating and shared scheduler.36 layout cases and2466 source tests pass; device
performance, real-account acceptance and release enablement remain unverified.

[[sessions/2026-10-25-Elven-Concepts]] records twelve initial concepts, then owner
approval of only six ear/woodland designs. Three ears have a small root-pivot QA
study; forest/page animation and actual three-layout adoption remain pending.
Runtime catalog is unchanged.

[[sessions/2026-10-25-PFP-Articulated-Motion]] replaces avatar PNG wobble with a
separate cached layer/pivot rig, water current/spray, gears, petals, panels and
articulated origami wings. Approved page borders are unchanged. Portrait pixel
invariance and36 local layout cases pass; future character assets remain unbuilt.

[[sessions/2026-10-24-Atelier-Perimeter-Waves]] extends the approved illustrated
waves around both sides/footer of all six local Atelier packs. Shared geometry,
scheduler, protected content and old collections remain; no native/device claim.

[[sessions/2026-10-24-Atelier-Header-Waves]] replaces the six Atelier upper lines
and cut-off crests with complete illustrated animated wave ribbons. Legacy packs
are unchanged; local36-case geometry coverage is not device certification.

[[sessions/2026-10-19-All-Followups-Acceptance]] records a fresh39-bundle browser
geometry matrix with468 owner/visitor layouts and three visually reviewed visitor
screenshots. [[bugs/LF-003-Frame-Device-QA]] remains needs-device; no art changed.

متابعة الواجهة [[sessions/2026-10-18-Apple-UI-Surfaces]] توحّد تبويبات
الرئيسية والاستكشاف وتحسّن أدوات المكتبة والإعدادات والمواد الوظيفية، مع
2119 اختبارًا ناجحًا وفحص AR/EN في المتصفح دون تغيير أصول الإطارات.

تطبيق قواعد Apple على التفاعل موثّق في [[playbooks/Apple-Interaction-Quality]]؛
أول إصلاح [[bugs/LF-067-Press-Motion-Feedback]] مع أدلة المصدر والمتصفح في
[[sessions/2026-10-18-Apple-Interaction-Quality]]. لا تحويل إلى SwiftUI أو تغيير لهندسة الزينة.

[design system](../../modules/lorefy-design-system.js) والثيمات و
[interface settings](../../modules/lorefy-interface-settings.js) يحددان المظهر.
[profile shop](../../modules/lorefy-profile-shop.js) يختار مجموعة الزينة؛
[frame motion](../../modules/lorefy-frame-motion.js) يملك هندسة وحركة مشتركة.
renderers الأصلية original (`lorefy-original-original.js`, removed 2026-12-14)،
autumn (`lorefy-original-autumn.js`, removed 2026-12-14)،
illustrated (`lorefy-original-illustrated.js`, removed 2026-12-14) ليست قواعد قياس مستقلة.

## عقد الإطار

- تطبيق زينة لا يغير avatar/banner الأصليين.
- القاعدة المشتركة تشمل owner وpublic profile، لا تعديل حزمة واحدة لإخفاء السبب.
- زران بكل جانب ومساحة crest وسطية، وهيدر وبنر وsafe area محسوبة معًا.
- ornament السفلي لا يُركّب من شريط raster مقصوص ولا يقتحم home indicator.
- وقف الحركة في hidden/offscreen وscheduler مشترك، لا loop مستقل لكل إطار.
- CSS overlays الشفافة لا ترث background placeholders الخاصة بالصور.

[[decisions/Profile-Frame-Geometry]] و[[playbooks/Profile-Frames]] هما المرجع
لتفاصيل القرار والأدلة السابقة، مع إعادة التحقق قبل تعديل الهندسة.

## التجارة

[[decisions/Temporary-Free-Bundles]] يحفظ قرار المجانية المؤقتة. مسار
decoration billing (`lorefy-decoration-billing.js`, removed 2026-12-14)،
[StoreKit bridge](../../ios/App/App/LorefyPurchases.swift)،
[server policy](../../supabase/functions/decoration-purchases/policy.mjs)
موجود؛ لا تحذفه ولا تفعّل تحصيلًا بسبب تنظيف المعرفة. ملكية Production
والتحقق بالخادم مختلفان عن local premium preview أو Sandbox.

الفحص: [frame motion](../../tests/frame-motion.test.js)،
[decoration](../../tests/profile-decoration.test.js)،
[paid collections](../../tests/paid-collections.test.js)،
[public appearance](../../tests/public-appearance.test.js)،
all-profile QA (`all-profile-banner-browser.cjs`, removed 2026-12-14).

[[systems/Profiles-Lists]] | [[systems/Native-Release]] | [[10-Open-Questions]]

2026-10-24: [[sessions/2026-10-24-Motion-Atelier]] adds six local original material
frames with actual body deformation and independent bitmap ornaments. Only these
six bypass reduced-motion freezing at owner request. Shared offscreen/background
pause and older preferences remain. Browser coverage:36 public-fixture cases,
not a physical-device or production certificate.

2026-12-13 — Fourteen built-in color families plus Classic and Custom. The picker previews each light or dark ramp. Public projection for the nine additional families requires migration 20261213120000_extended_preset_themes.sql. Verified locally with PGlite, including repeated application.

2026-12-13 — Storefront now filters by component, displays compact featured art, and previews selected parts with the reader's other equipped items. A single piece can be removed without clearing the rest. A blank static Studio thumbnail came from ResizeObserver clearing the bitmap after its first render. The frame renderer repaints still and reduced-motion art on resize. Ink details check the ledger before offering checkout, preview the remaining balance on confirmation, and link to wallet progress when short. Live entitlements still come from the existing backend.

Ink wallet (2026-12-13): owner-scoped balance, shared weekly InkCard, Studio and confirmed freeze, filtered totals for up to 50 latest ledger entries. Local demo is read-only. Existing server rewards and prices unchanged.
