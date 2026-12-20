---
kind: system
status: source-reviewed
date: 2026-10-14
aliases: ["بروفايل", "شخص", "لست", "قوائم", "مفضلة", "profile", "lists", "favorites"]
---
# البروفايلات والمفضلة واللستات

14 December 2026 · [[sessions/2026-12-14-Share-Plus]] · Owner menus now export all three nonempty folder kinds. A work or character pair can be compared without changing folder order.

[[sessions/2026-12-14-Interface-Audit]] records responsive [nameplates and visitor controls](../../styles/lorefy-portrait.css), the [visitor header](../../modules/lorefy-public-profile.js), and the [profile display matrix](../../qa/profile-display-browser.cjs). The decorated visitor can scroll the profile and still return or try the decoration.

2026-12-13 — Portrait 02 supersedes the six-style and seven-view counts below.
[Layout](../../modules/lorefy-profile-layout.js) adds Halo, Signature and Folio. [Views](../../modules/lorefy-library-view.js)
keeps Podium, Prints and Index separate from the Library page. [CSS](../../styles/lorefy-portrait.css) isolates
Flow from the tab bar and sizes banner art independently of handles and nameplates. [Public appearance](../../modules/lorefy-public-appearance.js),
[reader cards](../../modules/lorefy-user-discovery.js) and [visitor profile](../../modules/lorefy-public-profile.js)
accept the new choices. The [projection migration](../../supabase/migrations/20261213010000_profile_portrait_options.sql)
is pending review and deployment. Existing servers can fall back to Normal and Covers.

Verified 808 focused Node tests, matching copies in both iOS web asset trees, and 180 Chrome demo
cases with page border, avatar frame and studio nameplate (9 styles × 10 displays at Arabic light
390px and English dark 320px). Checked Flow tap-to-center, End key and opening the centered work.
Live visitor sync, migration execution and native devices remain unverified.

2026-12-13 — [Portrait](../../styles/lorefy-portrait.css) now finishes the six existing profile styles
and seven favorites views. It supersedes the earlier single-stylesheet note below.
[App](../../uploads/files/lorefy-app.js) uses favorite covers for an eligible default owner banner
and supplies saved works for the [picker](../../modules/lorefy-interface-settings.js).
[Sections](../../modules/lorefy-profile-sections.js) builds a swipe and keyboard gallery from displayed
works and searches only lists available to that viewer. [Reader layout](../../modules/lorefy-reader-layout.js)
omits completed checklist items and empty history grids. No new storage contract.

701 focused Node tests passed. Local Chrome demo exercised 42 style/view combinations each at
390 px Arabic dark and 320 px English light. After saving, each applied the selected style and
view with no horizontal page overflow. Also checked gallery to work detail as owner and visitor,
and Arabic and English list search on local fixtures. Matched the changed assets in both iOS web
copies. Physical device, live account sync and production service behavior remain unverified.

[[sessions/2026-12-11-Codex-UI-UX-Round-2]] checks owner profile control names and reader library focus
using local fixtures. Work share editor keyboard checks leave native export open.

2026-12-02 (owner request, six profile styles): [profile layout](../../modules/lorefy-profile-layout.js)
now lists six styles. Each maps to a base geometry via `attrs()`: `data-profile-layout` stays
normal/immersive/reader so every older sheet keeps working, and `data-profile-style` names the look:
normal, immersive (Panoramic), reader, card (normal base), cinema (immersive base), minimal (normal base).
All finishing lives in [profile styles](../../styles/lorefy-profile-styles.css) inside
`@layer lorefy-screens` with `!important`, which outranks the unlayered `html:root:root...` layout
rules. The banner art now fades out before the name in every style. The visitor page has
matching `.lf-reader-*` rules for the three new styles. [The whitelist migration](../../supabase/migrations/20261202120000_profile_style_layouts.sql) was
applied in production on 2026-12-02 (SQL editor); visitors on older clients still fall back to normal. LTR handles in Arabic need a physical
`text-align:right`/`padding-right`, because logical properties follow the handle's own `dir=ltr`.

2026-12-03 (owner request, recap share image + month map): the old aurora share poster
(`wrPosterLocalized`, Arabic-only, no covers) is replaced by `wrRecapPoster`, a 1080×1920 warm
"reading lamp" story: the year's number, goal bar, three facts, the top three covers as taped
prints, a 12-month strip with the busiest month in amber, taste and sign-off, in Arabic or English.
Covers load through `LorefyShareStudio.loadImage` (CORS fallbacks); a tainted canvas is redrawn with
lettered prints. Sharing goes through `LorefyShareStudio.nativeFileShare` (Capacitor share on
iOS), falling back to a download. The months bars became `wrBuildMonthMap`, a 4×3 tile map that
fills by each month's share of the busiest one (amber, ✦); future months are dashed.
Evidence: recap-integrity and placement tests, full suite, headless Chromium poster downloads in
Arabic and English. Not checked on a device share sheet.

2026-12-02 (owner request, header fixes + recap redesign): card, cinema and minimal headers are
fixed in [profile styles](../../styles/lorefy-profile-styles.css): card's top buttons sit inside the
card, cinema's banner is rounded with a lighter scrim (not clipped when the avatar has a decoration),
and minimal shows the user's banner again behind a fade mask. The journey card and the year summary
were redesigned around three rings, outer to inner: yearly goal, this week against the goal's
weekly pace (goal/52, or last week without a goal), and reading days in the last 7. `journeyRings`
in [reader layout](../../modules/lorefy-reader-layout.js) is shared by the card (`.lf-pj-*`) and
the summary (`.lf-rc-*`, `openWrappedInteractive` in growth-features), styled only in
[reading recap](../../styles/lorefy-reading-recap.css), which is unlayered with `html` prefixes.
The summary is a poster hero (blurred top-rated cover, year watermark), the rings with goal editing
and a year-end projection, months bars, a taste podium and a ledger bento. Evidence: journey and
placement tests, full suite (only the old 240KiB budget test fails), headless Chromium 390px in
Arabic/English, dark/light, empty log.

2026-12-02 (owner request, all three layouts): the owner overview gains a reading journey card
and a setup checklist in [reader layout](../../modules/lorefy-reader-layout.js). The journey reads
`lorefy.user.readLog.v1`: streak, this week against last week, a 16-week calendar (weeks start
Saturday in Arabic, Sunday in English), the busiest weekday and the yearly goal from
`lorefy.user.readingGoal.v1`. Its link opens the year summary, which growth-features built but no
profile button reached; `LorefyGrowth.openWrapped` is now exported and saving a goal dispatches
`lorefy:reading-goal`. The checklist (photo, bio, 3 favorites, 5 library works, first review) hides
when done or dismissed (`lorefy.user.profileChecklistDismissed.v1`, local only). Recent activity
shows the chapter or reading status instead of the type. Evidence: journey test, full suite, Chromium
Arabic dark 390px and English light 320px, normal and reader layouts. Visitor profiles unchanged.

2026-12-04: [[sessions/2026-12-04-Author-Pages]] adds personal author ratings, a Top authors
row under Favorite characters (owner page), full author pages, and an `authors` list kind in the
Lists tab.
2026-12-04: [[sessions/2026-12-04-Author-Page-Redesign-Votes]] redesigns the author page (capsule actions, info strip, verdict card) and adds shared author likes/dislikes (live in production since 2026-12-04).

2026-12-04: [[sessions/2026-12-04-Profile-Style-Bodies]] carries each of the six styles
below the tabs (Panoramic and cinema poster rails, card groups, minimal hairlines), adds titles
under favorite covers and fixes the reader Edit size and retry overlap. Owner page only.

2026-12-04: [[sessions/2026-12-04-Glass-Folders]] replaces the open-folder
artwork: up to three tilted covers peek out of one frosted glass pocket and fan
out on press, in a 2-column grid with name and count below. Profiles with both
works and character folders get filter pills that fade the others out.

2026-12-01: [[sessions/2026-11-30-Apple-Profile-Controls]] gives all three
layouts the same content hierarchy and quieter chrome. Owner and visitor
lists share a theme-matched open-folder grid. The first three images form
a wide fan behind the front, where the lead poster appears next to the title.
Full ranked items remain inside the list.
Profile activity is grouped by date and the overview library has titled works
and explicit reading filters. Storage, publication rules, saved appearances
and navigation behavior are unchanged. Source/browser only; no native build.

2026-11-15: [[sessions/2026-11-15-Public-Profile-Display]] fixes the deployed
appearance projection rejecting saved Showcase, after approval and SQL tests.
Visitor spines use resolved favorite count and full available rail width;
Reader no longer overrides their baseline.3618 source tests and450 browser
cases pass. The projection is live; updated renderer/CSS are source-only until
delivered. No user-state/RLS changes or new native binary.

2026-11-11: [[sessions/2026-11-11-Profile-Favorites]] removes image-edit badges
from profile favorites while retaining accessible editor entries. Selected-slot
cover action uses the existing picker and saved custom art, with account guards.
Showcase fills available width independently of header budget.12 owner and24
visitor cases plus People-search navigation pass. No build/service mutation.

2026-11-11: [[sessions/2026-11-11-Profile-Lootd]] bounds visited library cards42
and mixed owner/visitor Posts24, retains complete collections for search/More,
and pages visited connections50 at a time. Failures retain rows/offset while
dialog/account lifetimes reject stale results. Avatar is above the identity
overlay. Full3501/browser24 pass; all layouts/art/palettes remain. No build or
service mutation; physical-device and real-account acceptance remain open.

[[sessions/2026-11-03-Visitor-Profile-Polish]] removes the redundant Top 10
works display from visitor profiles without deleting saved rankings or lists.
Favorite rows, reading metrics, interactions and owner layout/theme remain;
visitor glass chrome resolves the profile owner's material tokens.

A-003 in [[sessions/2026-11-02-App-Interactions]] guards obsolete share-image
render work at async boundaries;3313 source tests/44 browser checks preserve
three layouts, formats, custom accent and close. Native delivery stays separate.

P-003 in [[sessions/2026-11-02-Profile-Interactions]] aligns visitor connection
and library dialogs with owner keyboard/isolation behavior, including restoring
focus/background on close, navigation and unmount.3283 source tests and276 new
browser checks pass. No visual redesign, native build or live writes.

P-002 in [[sessions/2026-11-02-Profile-Interactions]] restores full-width empty
favorite prompts, preserving labels and editor actions.3278 source tests and18
actual empty-layout interaction cases pass. Native and real writes remain open.

[[sessions/2026-11-02-Profile-Interactions]] P-001 repairs visitor follow/list
request lifetime, same-turn gates, confirmed counts and old-refresh rollback.
3276 tests/16 React-demo checks;120 layout/frame smoke checks. Real account,
device and all-pack/long-session acceptance remain independent.

[[sessions/2026-11-01-Profile-Material-Continuity]] removes flat section paint
behind favorites/recent/top-character content so the page gradient stays
continuous in every palette. Three actual layouts,11 palettes and320/390px:
474 browser checks passed. Walnut/books/actions/preferences remain unchanged.

[[sessions/2026-11-01-Character-Studio]] unifies owner top character/work search,
advances empty ranks and adds independent image commands across top/rated
surfaces. Stable article/grid wrappers avoid legacy book-button suppression and
320px overlap. Nested image edits preserve owner, drafts, quarter scores and rank.
Exact layout/theme assertions distinguish source/browser from device/cloud QA.
Final3234 source tests and184 interaction/layout checks passed; no real account
write or native build. Favorite-format layout verification also reran6/6 with
the actual immersive attribute rather than its Panoramic display label.

[[sessions/2026-11-01-Reading-Favorite-Type]] replaces unread favorite/wishlist/
rating weights with distinct reading-evidenced works. Shared canonical owner/
projection calculation, localized labels and bounded partial-catalog fallback;
3228 source tests/6 demo layout-language checks. No native or production change.

[[sessions/2026-11-01-Logical-Profile-Zero-Count]] preserves known server0 rather
than replacing it with stale review length.3165 tests/42 browser contract checks
across all three layouts; missing count still uses only the visited reader.

[[sessions/2026-11-01-Logical-Public-Review-Projection]] preserves unrated null,
zero dislike and negative reaction metadata at visitor collection/card boundary.
3158 tests/16 browser contract checks; actual cloud writes/device remain separate.

[[sessions/2026-10-29-Library-Shelf-Acceptance]]: normal Reader cover captions
must not participate in spines/Showcase. Scoped exclusion restores full spine
width and removes duplicate captions, without hiding normal-grid titles.
Managed decorative spine titles pass clicks to Open; Edit/Retry remain native.
All three owner layouts verified with1/2/3/4/7 favorites; saved7 and displayed3
Showcase stay separate. Visitor/device acceptance remains independent.

[[sessions/2026-10-29-UI-Foundation-Phase-Twenty-Two]] adopts owner rated-character
strip/gallery images only. Native Open and image Retry are independent; retain
custom image resolution, quarter scores and original dimensions. Release old
images before render/filter/removal and retain the last strip for parent teardown.
Nested dialogs pause gallery state; owner mismatch closes it even while inert.
2950 tests,86 fixtures. Favorite/public portrait paths remain separate.

[[sessions/2026-10-29-UI-Foundation-Phase-Twenty-One]] repairs modern Lists image
owners in owner and synthetic visitor views. Keep projected image URLs and
read-only envelope art. Retry/Add/rank tools are independent native controls;
reorder keeps unchanged nodes. Release owned images on view/search/removal,
Overview, account replacement and page teardown. Original storage/limits and
permissions unchanged; no real list saved.2940 tests,126 browser cases.

[[sessions/2026-10-29-UI-Foundation-Phase-Twenty]] adopts category preference
character-board images, not all profile images. All10 slots and custom-image
precedence retained. Explicit media cleanup covers search/category/parent removal;
old picker/file/save callbacks cannot reopen a new picker. No real board/photo
save; mock file boundaries and131 browser cases are not backend certification.

[[sessions/2026-10-29-UI-Foundation-Phase-Nineteen]] adopts portraits in legacy
per-work top-ten character lists and hub previews. Slot selection/removal, image
Edit and Retry are separate native controls; existing ranking limits/storage,
custom art and unchanged-node identity remain. Late cast respects current view.
Local fixture add/remove restored original content; no real list/image saved.
Category boards, modern profile-list images, public/rated tiles and avatars/
banners remain separate.2925 source tests,117 controlled browser cases.

[[sessions/2026-10-29-UI-Foundation-Phase-Eighteen]] repairs only character
rating-page portraits/current picker preview. Public/rated/profile character
tiles, list faces, avatars and banners remain distinct owners; do not report
them as adopted. No custom portrait, favorite, score or list was saved.

[[sessions/2026-10-29-UI-Foundation-Phase-Fourteen]] adopts managed work covers
across all owner layouts and visitor favorites/library previews/View all.
Visitor custom art remains owner-scoped; missing images keep book identity and
rank. Separate Open/Edit/Retry bypass the legacy slot editor capture; empty slots
and header still edit favorites. Character grids/avatars/banners are unchanged.
No profile or image save; isolated visitor fixtures are not live two-account QA.

[[sessions/2026-10-28-UI-Foundation-Phase-Ten]] aligns favorite/current-reading
and visitor-library title presentation across all three layouts. Full title,
automatic direction and text-sized two-line slots; no owner/visibility mutation.
Visitor library uses13px titles/12px metadata.24 isolated visitor cases augment
48 owner/boundary cases; no real two-account visit or device certification.

[[sessions/2026-10-28-UI-Foundation-Phase-Five]] improves the Settings child
Data center, not stored visibility. Profile lists keep public/private, legacy
lists keep link-only as their third option. Direct labels and wrapping names do
not translate user content. See [[systems/Privacy-Data]] for QA/service limits.

[[sessions/2026-10-28-UI-Foundation-Phase-Four]] improves Settings/Customize
presentation and its Profile/Appearance keyboard navigation. Existing React
tab state, all three layouts, images and profile-save contracts preserved.
No browser profile Save, privacy change or Photos action was performed.

[[sessions/2026-10-28-UI-Foundation-Phase-Two]] improves the shared character
image picker used by portrait edit controls: nested modal cleanup, keyboard
and background isolation, owner/lifetime guards and honest provider Retry.
Existing layouts, favorites, saved images and persistence API are retained;
device permissions and live persistence remain separate gates.

[[sessions/2026-10-28-UI-Foundation-Phase-One]] repairs the important-layer
reading-filter visibility regression without moving React nodes or changing
saved status. All3 owner layouts ×AR/EN ×3 tabs checked locally. Other profile
audit findings and physical-device verification remain open.

[[sessions/2026-10-27-Home-Library-Profile-Refinement]] refines all three original
layouts' content hierarchy, social/metric labels and utilities while preserving
banner/frame geometry and list envelopes. Overview panel/tab IDs are distinct.
2610 full tests; local bilingual/size/theme and frame checks, owner/device pending.

[[sessions/2026-10-27-Glass-Depth-Typography]] applies shared owner-token glass
materials and clearer Arabic/system typography without new layout geometry.
Navigation12px and book captions13px;36 profile cases after font load, plus main
screen and title checks. Local only; physical-device/owner acceptance separate.

[[sessions/2026-10-27-Ready-Themes-Hero-Bounds]] adds ready-made Light/Pink to
the cinematic palette bridge;36 new bilingual original-layout cases, plus main
screen/theme and title/poster geometry checks. Prior custom-only evidence did
not establish ready-theme consistency. Local/device acceptance stays separate.

[[sessions/2026-10-27-Profile-Custom-Glass]] extends the earlier detail pass to
all original Normal/Panoramic/Reader layouts, without replacing their geometry.
Custom colors now reach cinematic screens and sheets too.2587 source tests,
54 bilingual profile cases; local-only, owner/device acceptance remains open.

[[sessions/2026-10-26-Normal-Apple-Details]] records the owner's rejection of
generated alternatives: keep original layouts, polish Normal details first.
Typography, icons, control glass and reading labels are scoped to Normal;
Panoramic/Reader remain unchanged. A public four-book wooden-board overflow was
repaired without changing covers.2580 source tests and42 local browser cases;
actual device/upload/edit activation remain separate gates. Local only.

[[sessions/2026-10-24-Banner-Repairs]] adds full frame clearance in Reader,
small-phone identity stacking, authoritative saved image positioning and a live
editor/crop ratio contract. Small crests move below controls rather than collapsing.

[[sessions/2026-10-24-Profile-Header-Extent]] measures banner artwork through the
handle and decorated avatar, preserving identity flow and saved layout choices.
Includes public-renderer long-name QA; production projection remains separate.

[[sessions/2026-10-24-Wooden-Shelf]] supersedes favorites display limits: three
featured works / seven shelf slots, preserving saved choices and character limits.

[[sessions/2026-10-24-Book-Showcase]] adds the ranked book view independently
of profile layout. Live owner projection requires a separate whitelist review.

[[sessions/2026-10-23-Reader-Layout]] implements the selected design as the
third saved layout. Normal/Panoramic remain available; production projection
requires the pending whitelist migration. Earlier experiments remain historical.

[[sessions/2026-10-23-PromptSite-Profile]] records the replacement local visual
direction requested after rejection of the first profile draft.

[[sessions/2026-10-22-Local-Redesign-Profile]] begins the local-only sequential
redesign. Profile is in progress; other sections are queued. No GitHub push.

[[sessions/2026-10-20-Remaining-Skills]] يصفر خطأ الشخصيات عند تبديل النمط،
ويطابق نصوصAR/EN للنمط الحالي؛ اختباران جديدان وست حالات متصفح ناجحة.

[[sessions/2026-10-20-Skills-Application]] يضيف تنقل الأسهم وHome/End
ومحطة Tab واحدة إلى طريقة بحث محرر الشخصيات؛ ست حالات متصفح AR/EN
تتحقق من المسح وEscape ورجوع التركيز دون كتابة المفضلة.

[[sessions/2026-10-16-List-Keyboard-Focus]] يحافظ على تركيز أدوات الترتيب
والإزالة ويعلن الموضع الجديد، دون حفظ تلقائي أو فقد مسودة الاسم. دليل المصدر
والمتصفح منفصل عن VoiceOver والجهاز. [[sessions/2026-10-16-List-Tool-Clipping]]
أصلح بعدها عرض الأدوات الثلاث بأهداف لمس كاملة؛ لا يعني ذلك تركيب الإصلاح على الجوال.

## المالك والزائر

[public profile](../../modules/lorefy-public-profile.js) يعرض إسقاط الحساب
المطلوب. [user discovery](../../modules/lorefy-user-discovery.js) يفتح بروفايل
القارئ من البحث. [public appearance](../../modules/lorefy-public-appearance.js)
يطبّق مظهر ذلك القارئ؛ إعدادات الزائر ليست بديلًا عنه.

[[09-Data-Contracts]] و[[systems/Accounts-Sync]] يحميان حدود البيانات.
لا تختبر قارئًا حقيقيًا بتغيير بياناته؛ استخدم fixtures معزولة.

## القوائم والأقسام

[[sessions/2026-10-18-List-Removal-Public-Projection]] confirmed the missing live
public-list RPC and activated only that reviewed projection with owner approval.
Visibility choices remain unchanged. Owner cards/detail toolbar now expose
confirmed removal, including legacy folders, with account checks and pending
cloud-sync reporting; public fetch failures have retry.

[profile-sections](../../modules/lorefy-profile-sections.js) يملك Overview /
Lists / Posts والقوائم المرتبة. المفتاح `lorefy.user.profileLists.v1`؛ حد
التطبيع المحلي 40 قائمة و50 عنصرًا لكل قائمة، ومنع IDs المكررة. النوع works
أو characters. المالك يرى بياناته؛ الزائر يرى العامة فقط. تحفظ التغييرات
بعد التأكد من مالك الحساب، وتُرفض جلسة edit قديمة بعد تبديله.

ملفات [styles](../../styles/lorefy-profile-sections.css) تتضمن Folder preview
والجيب الأمامي والصور المروحية؛ لا تستبدلها بصورة مفهوم بدل صور الأعمال.
قائمة منشورات البروفايل تجمع المنشورات والمراجعات الخاصة بذلك القارئ.

## الهندسة والفحص

تقييمات الشخصيات: LF-009 في [[12-Device-Repairs]] يجعل العدد وعدد الأعمال
والمتوسط من التقييمات المحفوظة، لا من cast المحمل. تأخر تفاصيل البطاقة لا
يعني حذف التقييم، ولا نخلط إصلاح العدد بإصلاح تحديث معرض مفتوح أثناء التحميل.

[[sessions/2026-10-15-Gallery-Hydration-Repair]] أكمل المسار الثاني: بيانات
المعرض تتجدد مع بقاء البحث والتجميع، وRetry لا يحوّل فشل الشبكة إلى كاش فارغ.
النافذة مرتبطة بمالكها وتغلق عند تغيّره؛ لا تحديث DOM بعد الإغلاق.

[[bugs/LF-010-Character-Editor-Owner]] يحمي محرر الخانات الأربع أيضًا، وليس
المعرض فقط: مسودة الحساب القديم لا تحفظ في الحساب التالي، والبحث المتأخر
لا يعيد تنشيط نافذة مغلقة. [[sessions/2026-10-15-Character-Editor-Owner]].

[[bugs/LF-011-Character-Editor-Hydration]] يحدّث قائمة المحرر عند اكتمال cast،
ويفصل فشل الشبكة مع Retry عن cast فارغ حقيقي. البحث والخانة لا يضيعان.
[[sessions/2026-10-15-Character-Editor-Hydration]] يوثق المصدر والمعاينة فقط.

[[bugs/LF-012-Character-Editor-Locale]] يعالج نصوص محرر المفضلة الإنجليزية
وقص إجراء التبديل، مع بقاء الأسماء والعربية والمفاتيح المحفوظة دون ترجمة.

بعد [[sessions/2026-10-15-Privacy-Safety-Repairs]] يقرأ مركز البيانات القوائم
الجديدة أيضًا. تعديل الرؤية يمر عبر `setFolderVisibility` مع فحص المالك ووجود
القائمة الأحدث؛ لا يستخدم خريطة رؤية القوائم القديمة للقوائم الجديدة. المزامنة
المعلقة ليست تأكيدًا لتغير الرؤية في الخادم.

[profile-layout](../../modules/lorefy-profile-layout.js) وترتيب العناصر،
[public profile CSS](../../styles/lorefy-public-profile.css) والمفضلة والرفوف
تتداخل مع [[systems/Appearance-Bundles]]. احفظ الأربعة عناصر وbaseline واضحًا
ودون اصطدام بالتنقل، في owner/visitor وRTL/LTR والمقاسات الصغيرة.

الفحص: [public-profile-view](../../tests/public-profile-view.test.js)،
[profile-sections](../../tests/profile-sections.test.js)،
[profile-lists-unified](../../tests/profile-lists-unified.test.js)،
[favorites spines](../../tests/profile-favorites-spines.test.js)،
[QA public layout](../../qa/public-profile-layout-browser.cjs).

[[sessions/2026-10-18-Social-Profile-UI]] applies the shared segmented tabs,
metric hierarchy, compact Lists/Posts actions, readable ranked rows and social
post styling to owner and visitor. It preserves saved values and frame/banner
geometry. Count-only accessible names in legacy review actions remain separate.

[[systems/Appearance-Bundles]] | [[08-Feature-Router]] | [[10-Open-Questions]]

- [[bugs/LF-035-Profile-Relationship-Session]]: عزل متابعة/إلغاء متابعة وحظر/إلغاء حظر الملف حسب حساب الطلب. [[sessions/2026-10-17-Profile-Relationship-Session]]؛ الرؤية الحية منفصلة.

- [[bugs/LF-041-Profile-Read-Session]]: عزل قراءة الملفات والبحث والمتابَعين حسب جلسة المشاهد مع بقاء زيارة الآخرين؛ [[sessions/2026-10-17-Profile-Read-Session]]. الرؤية الحية والجهاز منفصلان.

- [[bugs/LF-062-Profile-Image-Editor]]: صور البروفايل والحفظ مرتبطان بمالك ونسخة المحرر وأحدث اختيار؛ فشل التجهيز ظاهر ولا تسقط النتائج القديمة على مسودة/حساب جديد؛37حالة جديدة،304مرتبطة،2037كاملة و5حالات Chrome؛ [[sessions/2026-10-18-Profile-Image-Editor]]. لا إلغاء أو اعتماد لكتابة خدمة حية.

- [[bugs/LF-064-Image-Preparation-Deadline]]: مهلة إجمالية 30 ثانية لتجهيز صور البروفايل ومرفقات المراجعة،مع رسالة AR/EN وحماية الصورة والنص السابقين ومنع النتائج المتأخرة؛ 28 حالة جديدة،343 مرتبطة،2076 كاملة و7 حالات Chrome منها مؤقت حقيقي؛ [[sessions/2026-10-18-Image-Preparation-Deadline]]. Photos والرفع والجهاز والخدمة مستقلة.

[[sessions/2026-10-21-Local-UI-Review]]: six local UI changes for owner testing; direct drag/pinch photo framing supersedes sliders. Explicitly uncommitted.

[[sessions/2026-10-21-Favorite-Slot-Checkmark]]: owner-selected outline/check selection replaces the large slot instruction box. Local review.

[[sessions/2026-10-21-Clean-Favorite-Controls]]: × removal on filled cards, no intro or shifting action row; search precedes mode tabs. Local review.

Unnecessary card rebuilding audit and fixes preserve unchanged editor/feed nodes; see [[sessions/2026-10-21-Stable-Rendering]].

Local profile workbench: owner and visitor use Overview, Lists and Activity. Activity filters posts and reviews independently; a slow post request must not hide existing reviews. Banner failures use the theme surface, not an enlarged avatar placeholder. No backend or saved layout changes.

2026-11-24, local favorites display: `modules/lorefy-library-view.js` and `modules/lorefy-public-profile.js` distinguish list rows from cover tiles for owner and visitor. Compact owner spine heights retain their title-dependent proportions; image retries stay inside narrow spines. `qa/profile-display-browser.cjs` measures actual list columns, row separation and compact spine height. No database or release change.

2026-11-24 (local): `modules/lorefy-profile-sections.js` restores the selected folder card and scroll position on Back. In-place public snapshots keep the detail open, but a private or removed folder must disappear; reselecting the Lists tab must not discard an edit. Regression: `node qa/profile-list-navigation-browser.cjs` with the local demo running. No device or live backend verification.

2026-12-01 (local): owner and visitor share the cover-stack list detail and numbered rows. The owner's options menu opens the correct editor for modern or older lists and keeps confirmation on Delete; the grid is navigation only. See [[sessions/2026-11-30-Apple-Profile-Controls]].

Favorite slot save investigation: bounded downloaded catalog cache, quota-only safe cache reclaim, and honest failed-save feedback; 82 focused checks plus save/reopen/reload in isolated demo. Device Hub storage pressure removed without changing saved favorites. [[sessions/2026-10-21-Favorite-Save-Quota]].

2026-12-04: [[sessions/2026-12-04-Updates-Taste-Banners]] adds a taste match card to visitor profiles (computed on the device) and a Follow button on author pages.

2026-12-13 (local) — Visitor profiles wait for a verified snapshot before showing shelves and public activity. Taste match uses in-memory viewer picks and public reader picks, with at least three unique titles per side. It combines title overlap (55%) and genre similarity (45%) when genre coverage is sufficient. Otherwise only overlap counts. Planned and dropped titles count only if favorited. The percentage circle beside Follow opens a detail sheet using the same titles as the Shared library filter. New to you excludes every saved title and favorite. No schema change.

Decorated layouts (2026-12-13): preserve per-style banner heights relative to frame top. Card title sits in padded identity while favorites are a page sibling. Keep both edges aligned to --edge minus 8px. Verified owner preview with decoration and podium at 440px.

2026-12-13 — The active build config (config/lorefy-build-public.json and ios-web/config/lorefy-runtime.js) targets lorefy-mumbai (tutbvvpklyqtykqoacbz). Recheck both before any deployment. Singapore is legacy. Applied supabase/migrations/20261213120000_extended_preset_themes.sql to Mumbai (remote 20261213094051). Transactional QA used two synthetic identities and sync_user_state, get_public_profile_artwork and get_public_profile_appearance. All 2970 combinations matched for both roles after the fix. Private profile withheld, rollback confirmed. Local visitor rendering verified 90 samples per language in modules/lorefy-public-profile.js. No real OAuth login or device test.

- [[sessions/2026-12-05-Audit-Privacy-Fixes#2026-12-20 · Discord|Discord 2026-12-20]] · android local checks cover profile tabs, favorites, review contrast and discarding appearance edits.

- [[sessions/2026-12-05-Audit-Privacy-Fixes#2026-12-20 · Beta reports|Beta reports 2026-12-20]] · Favorite works persist only on explicit Save. Spine titles remain available as fallback text.
