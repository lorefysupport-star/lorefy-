---
kind: system
status: source-reviewed
date: 2026-10-14
aliases: ["فصول", "الفصول", "ساعات", "الساعات", "قراءة", "مكتبة", "progress", "hours"]
---
# المكتبة والتقدم ومقاييس القراءة

[[sessions/2026-12-14-Interface-Audit]] checks that [Flow](../../modules/lorefy-library-view.js) keeps the centered book after rotation. [Shelves](../../styles/lorefy-shelves.css) keeps controls visible beside the book in short landscape windows. Position fields accept Arabic and Persian digits and reject malformed input.

Work details use styles/lorefy-detail-studio.css. modules/lorefy-work-guide.js shares
the chapter editor with the list and rankings. The grouped index opens a range without editing progress. Reader scores use up to 1,000
recent positive ratings for the work when signed in. Private notes stay local.
The session and notes shortcuts have been removed from the work footer. The reading diary stays available.
The author catalogue can filter by title, year and library membership and group works by year.
The work header uses the existing cast portraits when available. Its resume shortcut opens
the next chapter editor without changing progress. The chapter scrubber moves in groups of ten.

The library overview uses Desk in modules/lorefy-library-cinema.js and styles/lorefy-shelves.css.
Continue reading uses the existing status editor and saved units. Pins are local to the owner
on this device (lorefy.library.pins.v1:). They never change favorites or remote library rows.
The pin filter intersects status, query and format. The private page defaults to Flow on fresh installs. Its six extra scenes
(fan, deck, orbit, gallery, film and cinema) share flowTilt, native scroll snap and one Navigator
for the centered work. The wood bookcase uses CSS perspective and shelves. Keep pageOptions
separate from the public profile allowlist. Library return restores the focused work before
the cover animation reads the grid. The folder and long-press actions in modules/lorefy-library-studio.js
manage manual and smart groups stored on this device under lorefy.library.groups.v1: plus owner.
The default Added sort follows the manual shelf order. Deleting a shelf preserves all works.

[[sessions/2026-12-11-Codex-UI-UX-Round-2]] verifies that clearing either library search restores focus
to the field. Chapter navigation keeps focus on the selected control.

Local Home reading desk supersedes the earlier Home hierarchy below: the cover
opens details, the primary action opens the existing progress editor, and the
named reading queue switches works. Audience tabs now belong to the timeline
after the desk and stay below the masthead during scrolling. Verified switching
work, opening and cancelling the editor, switching audiences and pinned layout
in Arabic and English at 320/390/820 CSS pixels. No native build or remote sync.

2026-11-21 local Home reading pass: the resume section owns its artwork and
full-width Library link; reading metadata follows the interface direction.
The Home feed skips a confirmed empty friends rail but retains status/retry.
Verified both languages at 320, 390 and 820 CSS pixels, switching works and
opening Library. Browser evidence only; no release or device certification.

[[sessions/2026-11-21-Library-Workbench]]: local Library browsing redesign; no release or remote sync.

[[sessions/2026-11-14-Library-Formats]] adds the saved-format selector and scopes
status totals/results before paging, with owner-scoped return continuity. New
Library controls use the existing glass palette and retain all four layouts.
88 focused and96 browser layout cases; device/provider performance separate.

[[sessions/2026-11-11-Library-Lootd]] scopes the Lootd follow-up to Library:
local typing, cached snapshots,42-item render batches with full totals, stable
progress sorting and owner-scoped return state. Four modes and reading data stay;
empty filters recover locally and unresolved metadata is not an empty Library.
Focused27/new13, full3493 after final small-phone polish and AR/EN browser pass. No native build or
provider/device performance certification.

[[sessions/2026-11-10-Chapter-Runtime]] preserves the synchronous chapter-map
contract with an exact generated representation, not delayed totals. All3,120
records/fields/order match; full3452, focused37 and actual browser384/384 pass.
No count source update, new reading credit rule, build or service write.

A-009 in [[sessions/2026-11-02-App-Interactions]] replaces only the import cover
node when matching an edition, keeping select/focus/open review details stable.
Skip leaves an empty same-size holder; missing art uses the existing fallback.
3357 tests,40 new browser cases and48 import retry regressions pass. This is not
external-image availability or provider-import acceptance.

A-008 in [[sessions/2026-11-02-App-Interactions]] keeps the original editable
import matches and filters a per-attempt copy. Reincluding a skipped match after
a failed save now imports it; rollback/status/private-review contracts remain.
3353 tests and48 local CSV browser checks pass; no cloud or provider writes.

Chapter metadata follow-up in [[sessions/2026-11-01-Image-Delivery]] shares
identical pending chapter groups (actual rapid taps4 requests to1).3267 tests
and four AR/EN real-source browser contexts pass; retries and distinct work
identities preserved. No progress/rating writes or cross-account cache added.

[[sessions/2026-11-01-Image-Delivery]] reconnects chapter fallback images to the
actual displayed Work Studio poster, restores visibility after errors and keeps
trusted chapter art distinct from work art. Ten real Hunter x Hunter chapter
images and Berserk fallbacks decoded; no progress/ratings/state contract changes.

[[sessions/2026-11-01-Completed-Empty-Progress]] supersedes the old all-zero
completed exception: explicit Read with an empty checkpoint now captures known
totals once, including late catalog/chapter metadata. Owned earned empty review
snapshots recover independently; positive progress remains frozen and per-work
maxima avoid double-counting. Shadow Slave has a publisher-observed3233-chapter
baseline, not a final/live total.3225 tests/48 actual-app demo checks; native and
cloud acceptance remain open, no new build.

[[sessions/2026-11-01-Logical-Diary-Write-Retry]] repairs L-006: a failed history
write cannot advance the checkpoint or poison idle shortcuts.3175 tests/52
browser checks; later snapshot-only failures/crash atomicity remain unverified.

[[sessions/2026-11-01-Logical-Diary-Units]] repairs L-005: page/volume milestones
retain their unit on progress/start/completion; one event per update, unit-aware
dedup and unchanged legacy chapter shape.3172 tests/60 actual-app browser checks.
Cloud durability, OS sharing and device delivery remain separate gates.

[[sessions/2026-11-01-Diary-Idle-Work]] skips unchanged full-library JSON work
on DOM maintenance/safety polling, preserving real transitions, sessions and
owner checks.3149 tests/16 browser checks; not a whole-app startup speed claim.

[[sessions/2026-11-01-Home-Reading-Hierarchy]] aligns Home's displayed
percentage with the saved chapter/page/volume unit. Ongoing work shows the saved
checkpoint without a false final0% denominator. Stable header, in-flow reading
choices and explicit Library action verified:3137 full tests/288 UI checks.
Existing reading values/statuses and other Library consumers unchanged.

[[sessions/2026-10-30-Kitsu-Complete-Pagination]] removes the silent six-page
cutoff, deduplicates provider entry IDs and rejects incomplete pagination before
preview.3057 full tests/192 UI fixtures; CSV rerun180 with asserted theme/lang.
No real provider account, resumable job or public publication acceptance.

[[sessions/2026-10-30-Import-Written-Reviews]] retains explicit CSV review text,
fills missing owner text independently of existing Library membership, preserves
authored text/ratings/status/progress and deduplicates retries. Preview/opt-out,
private unrated records and rollback verified:3034 source tests/168 UI fixtures.
No public publication, live import, provider-review fetch or native delivery.

[[sessions/2026-10-29-Library-Shelf-Acceptance]] verifies Library counts through15,
seven spines per row and triplet Showcase rows without a total Library cap.
Decorative managed spine titles no longer intercept the native Open button.
Original wood/supports, progress, IDs and cover choices unchanged. F12 local
acceptance is not full filter/sort/search or physical-device certification.

[[sessions/2026-10-29-UI-Foundation-Phase-Fifteen]] adopts Home Continue reading
artwork states without changing checkpoint summaries, known-total logic or the
four-work selection limit. Failed thumbnails still select their work. Explicit
poster/background retry preserves progress and source, with no automatic loop.
Actual Home-to-work navigation verified in2 isolated browser fixtures.

[[sessions/2026-10-29-UI-Foundation-Phase-Fourteen]] adds managed cover states
to the main Library and Reader current-reading rows. Card geometry/progress,
completion badges, source strings and all Library items are retained. Native
Retry/Open are separate; missing art is not an empty library/favorite entry.
2887 full tests,53 browser cases and26 geometry comparisons; no saved-state write.

[[sessions/2026-10-28-UI-Foundation-Phase-Ten]] adds display-only title direction,
two-line slots and growing tracks/captions across Home, Library and profiles.
Progress metadata follows app language separately from source titles. Showcase
captions update on source title changes, coalesced in one animation frame.
Saved titles/checkpoints, calculations and total Library counts remain unchanged.
2833 source tests,72 local browser cases; physical text scaling remains open.

Display vocabulary is owned by `LorefyI18n.readingStatusLabel` and
`readingStatusEmpty`; see [[sessions/2026-10-28-UI-Foundation-Phase-Nine]].
Keep historical saved keys, selection/filter callbacks and completion/progress
algorithms unchanged. Publication metadata is separate.22 new tests,2814 full
suite,51 browser cases; no real import or hardware check.

[[sessions/2026-10-28-UI-Foundation-Phase-Three]] refines import presentation,
visible validation and recovery while retaining draft inputs, source matching,
stored status values, confirmation and `imApply` rollback/session guards.
2705 full tests,20 local browser cases without confirming a real import.
Live fetch/save durability and native file access remain independent gates.

[[sessions/2026-10-27-Home-Library-Profile-Refinement]] adds contextual empty-search
recovery, readable checkpoints,320px toolbar/shelf fixes and whole-Library refresh.
No decorative cover background or data migration. All four views preserved;
Home reuses saved-unit/known-total formatting without an invented denominator.

[[sessions/2026-10-24-Wooden-Shelf]] adds realistic mounted wood and seven books
per library shelf row without limiting the library's total items.

[[sessions/2026-10-24-Book-Showcase]] adds the local ranked three-book view
alongside Covers/Bookshelf/List without changing status, progress or saved work order.

[[bugs/LF-072-Reading-Intent-Label]] changes only the picker display to
`أرغب بالقراءة` / `Want to read`. The persisted wish key and click/save identity
are untouched; no migration, automatic save or metric change.
[[sessions/2026-10-19-Reading-Intent-Label]]:7 added,38 focused,2190 full passing;
Arabic demo opened with the previous Completed choice unchanged.

[[bugs/LF-068-Review-Rating-Restore]] يمنع متوسط التفاصيل من استبدال التقييم
اليدوي عند فتح محرر المراجعة؛ لا يغير حالة القراءة أو checkpoint. عرض الحالات
المسمّى والاختيار بلوحة المفاتيح موثقان في [[sessions/2026-10-19-Work-Experience]].

القاعدة المحدّثة بطلب المالك في 18 أكتوبر: [[sessions/2026-10-18-Rating-First-Completion]]
يجعل نشر تقييم عمل غير مسجل إضافةً للمكتملة مع التقاط إجمالياته مرة واحدة.
أي إدخال مكتبة أو checkpoint صريح (حتى الصفر) أو علامة إزالة يمنع الاستبدال؛
فشل الطلب أو تغير الحساب/الحالة يمنعه أيضًا. تحميل مراجعات قديمة لا يملأ
العدادات تلقائيًا، وحذف التقييم يبقي المكتبة والتقدم.

[[sessions/2026-10-16-Review-Progress-Independence]] أزال استدعاء الإكمال من
نشر المراجعة، حتى لا تتغير الحالة الصريحة أو checkpoint إلى إجمالي الكتالوج.
سياسة تهيئة المدخل القديم المفقود بقيت مستقلة ولم تُلغَ بهذا الإصلاح.

[[sessions/2026-10-16-Home-Continuation]] يعيد ربط المتابعة بالرئيسية الاجتماعية
الحالية، من checkpoint فعلي ومعرّف العمل لا نص حالته. يعرض موضع التوقف دون
نسبة مختلقة، ولا يعيد كتالوج الرئيسية القديم أو يغيّر أي تقدم تلقائيًا.

## الحقائق التي لا تختلط

حالة العمل في المكتبة، checkpoint الفصول/الصفحات/المجلدات، إجمالي العمل في
الكتالوج، وجلسة القراءة: مفاهيم مختلفة. [reading-metrics](../../modules/lorefy-reading-metrics.js)
يحسب الإجماليات من التقدم المحفوظ للأعمال الموجودة بالمكتبة.

الوقت المعروض **تقدير**: الفصل × 12 دقيقة، أو الصفحة × 1.5 عند غياب الفصول،
أو المجلد × 90 عند غياب الاثنين. هذه تمثيلات بديلة لنفس العمل وليست أوقاتًا
إضافية تُجمع معًا. الساعات تُقرّب من الدقائق. لا تسمّه وقت قراءة مقاسًا فعليًا.

[[sessions/2026-10-16-Reading-Estimate-Labels]] يربط هذا العقد بالتسميات الظاهرة
وشرح الحساب في الإحصاءات. لا يغيّر checkpoints أو يجعل الإصلاح مثبتًا على الجوال.

[[sessions/2026-10-16-Statistics-Activity-Dates]] يطابق أعمدة النشاط مع مفاتيح
الأيام المحلية التي يرسلها التطبيق. لا تُفسّر هذه المفاتيح كتوقيت UTC للقارئ،
ولا تكتب عملية عرض الرسم تاريخًا أو تقدمًا جديدًا.

## العقد

2026-10-27 superseding publication policy:
[[sessions/2026-10-27-Durable-Inbox-Review-Credit]]. Successful publication earns
a saved review completion snapshot without changing any library status or manual
checkpoint. Totals take a per-unit maximum, never double-count. The18 October
automatic Completed-status policy below is historical; public SQL parity open.

- عند إكمال عمل، يلتقط `completionCheckpoint` إجماليًا متاحًا في تلك اللحظة.
- rendering لا يرفع تقدم القارئ كلما تغيّر إجمالي provider.
- تهيئة عمل مكتمل قديم تتم عند غياب checkpoint أو فراغه بالكامل (تحديث 1 نوفمبر)، وبشكل محفوظ مرة واحدة بعد توفر الإجمالي، لا على كل render. أي تقدم موجب محفوظ لا يُستبدل.
- تحميل المراجعات القديمة لا يهيئ حالة مكتبة أو اكتمالًا؛ النشر الحالي لعمل غير مسجل يتبع LF-066 مع حفظ كل حالة أو تقدم سابق.
- نسبة مجهولة ليست نسبة مختلقة، والصفحات غير الفصول.

## حدود المصدر

[[sessions/2026-10-15-Diary-Feedback]] أصلح حجب دالة النصوص بمتغير `text` محلي:
نجاح حفظ الملاحظة/الاقتباس ونجاح النسخ يعلنان النتيجة دون خطأ JavaScript، ورفض
Clipboard يعلن فشلًا. بقاء النص محفوظًا سابقًا لا يثبت أن واجهة التأكيد كانت صحيحة.

[[sessions/2026-10-15-Diary-Drafts]] يمنع المزامنة من استبدال محرر ملاحظة أو
اقتباس مفتوح لنفس الحساب، مع تسجيل التقدم في الخلفية. السجل والمسودة يتبعان
الحساب الذي فتحهما؛ التبديل يغلق الواجهة القديمة ويمنع حفظها باسم الحساب التالي.

[[sessions/2026-10-15-Live-Reading-Spoilers]] ربط حماية الحرق ومحرر الملاحظة
بالموضع الحالي نفسه، دون استعادة legacy بدل الصفر. قسم الفصول يحدث العداد
والعلامات دون استبدال مسودة التعليق. إجمالي العمل يأتي من facts والمصادر،
ولا يُقرأ من نص تقدم المستخدم مثل «6 فصل مقروء».

[[sessions/2026-10-15-Reading-Ownership]] أصلح أولوية `chapter` على `ch` عند
وجود صفر صريح. زر متابعة الفصول لا يستعيد رقم legacy بدل الصفر الحالي.
إجراء القراءة والتراجع يتبعان مالك القسم الذي فتحه، ويرفضان إجراء حساب سابق؛
التراجع لا يستبدل تعديلًا أحدث لنفس العمل ولا يعيد باقي المكتبة إلى نسخة قديمة.

[التطبيق الرئيسي](../../uploads/files/lorefy-app.js)،
[library view](../../modules/lorefy-library-view.js)،
[diary core](../../modules/lorefy-reading-diary-core.js)،
[diary UI](../../modules/lorefy-reading-diary.js)،
[chapter detail core](../../modules/lorefy-chapter-detail-core.js).

الفحص: [metrics stability](../../tests/reading-metrics-stability.test.js)،
[status policy](../../tests/reading-status-policy.test.js)،
[checkpoint history](../../tests/reading-checkpoint-history.test.js)،
[library](../../tests/library-view.test.js)، [diary](../../tests/reading-diary.test.js).

[[decisions/Saved-Reading-Metrics]] | [[playbooks/Reading-Metrics]] |
[[09-Data-Contracts]] | [[systems/Profiles-Lists]]

## الافتراضي لا يحوّل التقدم
[[sessions/2026-10-16-Diary-Position-Defaults]] تربط اختيار موضع الملاحظة بالتقدم الموجود ثم نوع العمل. الكتاب/الرواية يبدأ بصفحة عند غياب checkpoint؛ التعديل والمدخل الصريح والاختيار اليدوي محفوظة. لا أثر على تقدم القراءة أو قيم اليوميات القديمة.

[[sessions/2026-10-17-Review-Library-Lifecycle]] يحل محل تهيئة المكتبة المفقودة من تقييم قديم. الحالات والتقدم الموجودان لا يُحذفان عند مسح المراجعة، ولا تُنظف سجلات قديمة تلقائياً.

- [[bugs/LF-037-Chapter-Review-Session]]: عزل نشر/حذف تقييم الفصل مع بقاء الدرجات والحرق وفلتر المالك؛ [[sessions/2026-10-17-Chapter-Review-Session]].

- [[bugs/LF-044-Import-Request-Session]]: معاينة الاستيراد وتأكيده تخص حساب الفتح والمحاولة الأحدث؛ [[sessions/2026-10-17-Import-Request-Session]]. فشل الحفظ المحلي والخادم والجهاز مستقلون.

- [[bugs/LF-045-Import-Save-Failure]]: فشل الكتابة لا يعلن نجاح الاستيراد، مع تراجع متحقق وإعادة محاولة أو توضيح الحفظ الجزئي؛ [[sessions/2026-10-17-Import-Save-Failure]]. المزامنة والجهاز منفصلان.

- [[bugs/LF-046-Import-CSV-Records]]: قراءة CSV/TSV كسجلات كاملة، دون تحويل أسطر المراجعة لأعمال، ورفض الاقتباس الناقص؛ [[sessions/2026-10-17-Import-CSV-Records]]. فحص Cloud/الجهاز مستقل.

- [[bugs/LF-065-Runtime-Cleanup]]: ملخص كتالوج2,991 بايت وتحميل فهرس المعرّفات عند الحاجة،مع إزالة كود اختصار متقاعد وتنسيقاته وتوثيق المسؤوليات؛موارد بداية الرئيسية أقل29.06% في Chrome المعزول؛15 اختبارًا جديدًا،180مرتبطة و2091كاملة؛ [[sessions/2026-10-18-Runtime-Cleanup]]. حجم التثبيت وFPS والجهاز والخدمة مستقلان.

## طرق عرض المكتبة الجديدة (2026-12-02)
- أضيفت ثلاث طرق: انسيابي `flow` (Cover Flow ثلاثي الأبعاد مع انعكاس)، مكدّس `stack` (بطاقات بلون الغلاف تتكدس أعلى الشاشة بـ sticky)، فسيفساء `mosaic` (ما تقرؤه حالياً بلاطة 2×2 مع حلقة تقدم ونسبة).
- المصدر: [view](../../modules/lorefy-library-view.js) (`cardFacts`، `decorateCards` يضع `--i/--p/--pi/--cover` و`.is-reading`، و`flowTilt` يحسب الميل أثناء التمرير) و[CSS](../../styles/lorefy-library-views.css). اختبار: [library-views](../../tests/library-views.test.js).
- قرار: الميل في Flow بالـ JS لا بـ `animation-timeline: view()` لأن Chromium يحسب التقدم خطأ في RTL وSafari القديم لا يدعمه. قواعد عرض الأغلفة القديمة (`display: contents` وصفوف grid) تتسرب لأي وضع جديد، فتُلغى صراحة في الملف الجديد. محوّل العرض صار 4×2 داخل طبقة `lorefy-ios-controls` لأن `!important` في طبقة أبكر يغلب.
- تحسينات الأوضاع القديمة: صفوف القائمة أصغر مع شريط تقدم وتظليل عند الضغط، وإزالة الشرطة تحت عناوين العرض البارز، وخط رفيع حول كل غلاف، وضغطة بخاصية `scale` (لا `transform` كي لا تتعارض مع ميل الأغلفة)، وشريط تقدم أسفل الكعب في رف الكتب والغلاف في العرض البارز.
- البروفايل: الأوضاع الجديدة تعمل في مفضلات صاحب الحساب (`syncProfileFavorites` ← `decorateTiles`) وفي رف وزاوية مكتبة الزائر (`lorefy-public-profile.js` يضع الصنف و`data-library-view`، و`mount()` يكمل `--cover` والميل). حد المفضلات: flow/mosaic = 5.
- الزائر يحتاج القائمة البيضاء الجديدة في ثلاثة أماكن: `lorefy-public-appearance.js`، `lorefy-user-discovery.js`، ودالة SQL `get_public_profile_appearance` عبر [20261202180000_public_library_views.sql](../../supabase/migrations/20261202180000_public_library_views.sql) (استبدال محروس؛ طُبّق على الإنتاج في 2026-12-02 بموافقة المالك من محرر SQL، والتحقق بعده: القائمة الجديدة موجودة وفحوص الخصوصية والحظر سليمة). بدونها يرى الزائر «أغلفة».
- ملاحظة اختبار: `requestAnimationFrame` لا يعمل في تبويب خلفي، فلا يُركّب MutationObserver الميل هناك؛ استدعِ `LorefyLibraryView.mount` يدوياً عند الفحص.
- حدود التحقق: متصفح المعاينة فقط (عربي/إنجليزي، داكن/فاتح، 320px)؛ لم يُفحص على جهاز iOS ولا أداء التمرير الفعلي.

2026-12-03 (محلي فقط): المكتبة تعرض عدّ الرف تحت العنوان (`shelfCount` مع مطابقة العدد العربي) وبطاقة «الأقرب للإنهاء» صارت بغلاف وشريط تقدم، وتظهر الآن في «الكل» أيضاً (تختار من الأعمال قيد القراءة فقط). التطبيق يمرر `cover/fallback/onCoverError` إلى `CheckpointLink`. المصدر: [library cinema](../../modules/lorefy-library-cinema.js) و[CSS](../../styles/lorefy-discovery-cozy.css)؛ اختبار: [library-cinema](../../tests/library-cinema.test.js). التحقق: متصفح headless فقط.

2026-12-03 (محلي فقط): في تبويب «الكل» من المكتبة (دون بحث أو نوع، و3 أعمال فأكثر) بطاقة «لمحة عن مكتبتك» (`Insights` في [library cinema](../../modules/lorefy-library-cinema.js)): أنهيتها، أقرؤها، فصول مقروءة (من التقدم المحفوظ بوحدة الفصل فقط)، أيام متواصلة (`LorefyReaderLayout.journeyStats` على `lorefy.user.readLog.v1`)، شريط توزيع الأنواع (أعلى 4 والباقي «أخرى»)، وأعلى 3 تصنيفات يعرفها `LorefyExploreStudio.genreLabel` بالعربية والإنجليزية (وسوم مثل Long Strip وArabic تُستبعد). زر «رحلتي القرائية» يفتح الحساب. وتحتها `NextPick` «لا تعرف ماذا تقرأ بعدها؟» يختار عشوائياً من «أرغب بالقراءة» مع زر اختيار آخر (يظهر أيضاً في تبويب أرغب بالقراءة). التطبيق يمررها في `renderLibrary` في [lorefy-app](../../uploads/files/lorefy-app.js). مفتاح الإصدار `20261203-explore-moods-v1` وذاكرة SW `apple-foundation-v11`. اختبارات: [library cinema](../../tests/library-cinema.test.js). فُحص في المتصفح (عربي داكن، إنجليزي فاتح، 320 و390)؛ لم يُفحص على جهاز.

2026-12-04 (local only): the reading journey card shows «شهرك في Lorefy» from `monthStats` in [lorefy-reader-layout.js](../../modules/lorefy-reader-layout.js). Days 1–7 recap the finished month against the month before; later days show the month so far against the same days of last month. Hidden when that month has no chapters. Read log only, no server. Reader layout and recap CSS v=20261204-month-recap-v1 (pinned in tests/reading-typography.test.js).

## الحبر (Ink) والتحديات وتجميد السلسلة (2026-12-04)

Decision (owner, 2026-12-04): free app funded by optional rewarded ads that pay Ink (Discord-Quests style), instead of a premium tier. App Store purchases stay: paid banners are planned, so `decoration_purchases` and `LorefyPurchases` are kept, not removed. Ads need a native SDK (AdMob via Capacitor) and a native build, not done yet.

- Server ledger: [20261204150000_ink_ledger.sql](../../supabase/migrations/20261204150000_ink_ledger.sql). `ink_ledger` rows (reason reading/challenge/ad/freeze/grant), unique (user, reason, ref); readers select their own rows only. `get_ink()`, `claim_ink(kind, ref, chapters)`, `spend_ink(item, ref)`, all amounts server-side: reading 1 Ink a chapter, max 10 a day (ref = local date, current_date−2..+1); challenges days3 15, chapters15 20, review 15 (review checked against `reviews`/`chapter_reviews` with one day of time-zone slack), one claim per challenge per week; freeze 30 Ink for a day in the last 7, advisory lock per reader. Reason `ad` is reserved for a future service-role edge function with AdMob server-side verification.
- Applied to production 2026-12-04 with owner approval, via the dashboard SQL editor in one transaction (text checked against the file first). Verified there: all four functions security definer; authenticated can run get/claim/spend, anon cannot, nobody can run ink_balance; RLS on; authenticated cannot insert; 0 rows; get_ink without a session returns balance 0. Not recorded in remote schema_migrations (same as the other Nov–Dec migrations). The card stays hidden until `get_ink` answers.
- Client: `getInk/claimInk/spendInk` in [lorefy-backend.js](../../backend/lorefy-backend.js) (live mode only). `InkCard` inside `ReadingJourney` in [lorefy-reader-layout.js](../../modules/lorefy-reader-layout.js): claims today's and yesterday's reading, shows balance, three weekly challenges (`weekChallenges`, same week start as the journey: Sat AR / Sun EN) and the freeze offer (`freezeOffer`: first missed day of the last week right after a read day). "Already claimed" refreshes instead of erroring.
- Frozen days are cached in `lorefy.user.streakFreezes.v1`; `journeyStats` and both streak loops in [lorefy-growth-features.js](../../modules/lorefy-growth-features.js) (`frozenDay`) skip them without adding to the streak.
- Limit: reading counts come from the device; the daily cap bounds a forged count. Store-side Ink balance and exclusive Ink packs wait for new art.
- Tests: tests/ink-ledger-sql-runtime.test.js (PGlite), tests/profile-journey.test.js, tests/profile-read-session.test.js. Browser: AR dark and EN light at 375px with a stubbed live backend. Versions: backend/growth ink-v1, reader layout and recap CSS ink-v2, SW apple-foundation-v19.

### Rewarded ads for Ink (2026-12-04)

- Plugin `@capacitor-community/admob` 8.5.1 (exact; 9.x needs Capacitor 9). SPM entry added to `ios/App/CapApp-SPM/Package.swift` by `cap sync`; `AdMobPlugin` in capacitor.config.json.
- [lorefy-ads.js](../../modules/lorefy-ads.js): consent (Google UMP; the message itself is set up in the AdMob console) → initialize → rewarded ad with server-side verification user id = Supabase user id. No ATT prompt and no `NSUserTrackingUsageDescription`: no tracking, lower ad revenue. AdMob app "Lorefy" (iOS, not yet linked to the App Store listing) `ca-app-pub-4140244527815835~5000884425` in Info.plist; rewarded unit "Ink reward" `ca-app-pub-4140244527815835/8325438803` (5 Ink) in lorefy-ads.js with `isTesting` false. `SKAdNetworkItems` has Google's id only (no mediation).
- Owner decision 2026-12-04: ads live only in the decoration store and play only when the reader taps. The store has a fourth tab «الحبر / Ink» (`InkPage` in [lorefy-profile-shop.js](../../modules/lorefy-profile-shop.js), shown only when `inkTabAvailable()`: native app, signed in, live backend) with the balance, «مهمة اليوم» ad quest (progress ads_today/ads_limit, «شاهد واكسب 5 حبر»), ways to earn (work reviews, weekly challenges) and spend (freeze 30). The reading-journey Ink card no longer offers ads (tests/admob-reward.test.js asserts both). Tabs size with `minmax(max-content,1fr)` so «My collection» stays on one line at 320 px. Verified in the browser (AR/EN, dark/light, 320 px) with a stubbed plugin and backend, not on a device.
- Owner decision 2026-12-04: Ink for reading chapters is replaced by Ink for written work reviews. [20261204170000_ink_review_rewards.sql](../../supabase/migrations/20261204170000_ink_review_rewards.sql): trigger `zz_reward_review` on `public.reviews` (insert or body update) pays 5 Ink when the body has at least 20 characters, once per work (ref = md5(work_id)), at most 3 a UTC day; `claim_ink` now accepts only 'challenge'; `get_ink` adds `reviews_today`/`reviews_limit`. The client no longer calls `claimInk('reading')`. Covered by tests/ink-ledger-sql-runtime.test.js. Applied to production 2026-12-04 on the owner's yes, in one transaction from the SQL editor (editor text hash-matched to the committed file). Checked after: reason check includes 'review'; trigger zz_reward_review enabled; reward_review/get_ink/claim_ink security definer with empty search_path; anon has no execute, authenticated executes get_ink/claim_ink but not reward_review; get_ink returns reviews_today/reviews_limit; claim_ink no longer contains 'reading'. 0 review rows at apply time. A real review saved from a device is not yet observed paying Ink.
- Server: [admob-reward](../../supabase/functions/admob-reward/index.ts) edge function (GET, deploy with JWT verification off; secret `ADMOB_REWARDED_AD_UNITS`). Verifies Google's ECDSA signature over the raw query before `&signature=` with keys from gstatic (cached 1 h), our ad unit, timestamp within 24 h, uuid user. Pure checks in `policy.mjs`, tested in tests/admob-reward.test.js. Key fetch or database failure → 500 (AdMob retries); invalid → 400.
- [20261204160000_ink_ad_rewards.sql](../../supabase/migrations/20261204160000_ink_ad_rewards.sql): `record_ad_reward(reader, transaction_ref)` service role only, 5 Ink an ad, at most 5 a UTC day, once per transaction, per-reader lock; `get_ink` adds `ads_today`/`ads_limit`. Applied to production 2026-12-04 (checked: security definer, service_role only); admob-reward deployed the same day with JWT verification off (unsigned GET → 400, POST → 405). Secret `ADMOB_REWARDED_AD_UNITS` = the rewarded unit. The unit's SSV callback URL is the function, verified with Google's test callback (Google's real signature passed in the edge runtime). That test sends `ad_unit=1234567890`, which the function refuses: to re-verify, add it to the secret for a minute and remove it after.
- Local `npm run ios:sync` stops at tools/patch-apple-sign-in.mjs when node_modules was already aligned (exact 8.4.3); on a clean EAS install it works. Locally run the remaining steps by hand.
- EAS production build 38 (1.0) finished 2026-12-04 with the real AdMob ids (build 0e125bfd-1994-46ab-afaa-cfc66b07fa75); not submitted to TestFlight. Build number moved 35 → 38 because 37 was already used.
- European consent message "Lorefy consent (EU)" published 2026-12-04 in AdMob Privacy & messaging (English only: AdMob offers no Arabic; Do not consent button on in every country; privacy policy https://lorefy-help.m-a-f-sh10.chatgpt.site/privacy/). Google asks apps to offer a way to change that choice later; since 2026-12-04 the Privacy and data sheet (`modules/lorefy-product-tools.js` openDataCenter) shows an Ads section with «خيارات خصوصية الإعلانات / Ad privacy choices» only when UMP reports `privacyOptionsRequirementStatus` REQUIRED; it calls `LorefyAds.showPrivacyChoices()` (`showPrivacyOptionsForm`) and re-checks consent before the next ad. Covered by the last test in `tests/admob-reward.test.js` and a stubbed-plugin browser check; Google's real form on an EU device is not yet verified (needs a new native build).
- App Store privacy answers published in App Store Connect 2026-12-04 as written in docs/APP_PRIVACY_ANSWERS.md: added Coarse Location, Device ID, Advertising Data, Crash/Performance/Other Diagnostic Data (not linked, no tracking); Product Interaction gained Third-Party Advertising and Analytics.
- AdMob payments account added by the owner 2026-12-04 (AdSense, Saudi Arabia).
- 2026-12-04: Ink became a currency in the store: balance in the store header, own Ink mark, wallet page with recent activity, Ink tab without ads. See [[sessions/2026-12-04-Ink-Wallet-Store]].
- Owner still has to: link the AdMob app to the App Store listing once live and mention AdMob in the hosted privacy policy.

- [[sessions/2026-12-05-Audit-Privacy-Fixes#2026-12-20 · Beta reports|Beta reports 2026-12-20]] · Uniform scene stride and manual checkpoints beyond dated publisher counts.
