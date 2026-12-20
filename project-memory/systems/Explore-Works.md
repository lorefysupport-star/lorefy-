---
kind: system
status: source-reviewed
date: 2026-10-14
aliases: ["استكشاف", "تفاصيل", "أعمال", "شخصيات", "مشابه", "explore", "relations", "characters"]
---

Explore uses modules/lorefy-explore-studio.js and styles/lorefy-discover.css.
The three spotlight works are excluded from the recommendation preview. Short means
up to 250 known pages or 40 known chapters. The 4+ filter requires a sourced score.
Switching filters or refreshing a batch does not modify reading preferences.
Format results can render from the local catalogue while the remote ranking loads.
2026-12-12 — Format and publisher cards omit work totals. Search result counts remain.
121 focused source tests passed locally. No native device check.

[[sessions/2026-12-04-Taste-Recency]] confirms one per-account taste engine for
Home and Explore, built on onboarding choices, and makes recent reading (from the
diary) outweigh old reading. Home now applies recommendation feedback too.

[[sessions/2026-10-30-Search-Audit]] adds measured search/character work budgets:
hidden recommendations stop during search, native format input debounces scans,
People query no longer awaits follow IDs, and character cache/remote misses skip
wholecatalog indexing. Partial All/الكل failures keep cards+Retry in AR/EN.
3111tests and local browser pass; device/provider coverage limits remain.
# الاستكشاف وتفاصيل الأعمال والشخصيات

[[sessions/2026-12-14-Interface-Audit]] covers [compact Spotlight](../../styles/lorefy-discover.css), [paired artwork recovery](../../modules/lorefy-cover-media.js), [chapter navigation and ratings](../../modules/lorefy-chapter-detail.js), and work options on narrow screens. Cover and backdrop failures on the same featured work share one retry action.

Local Explore phone preview (2026-11-21): the featured artwork is scoped to
its own section below navigation. Returning from a work restores the carousel
position for the same reader. Checked the round trip in Arabic and English;
74 focused tests passed. Static loopback does not serve the /api/media proxy,
so the preview cannot verify production fallback for unavailable remote covers.

[[sessions/2026-11-10-Explore-Lootd]] adds query-only shard loading, guarded
global search pagination and data-based result memoization. Hidden category
summaries are deferred/linear; Types no longer ranks recommendations. Direct
format selection and theme-correct search controls retain the chosen cinematic
identity. Bounded grids avoid short offscreen estimates; edition actions only
reserve space when present. Full3480 and AR/EN local browser pass; physical
device latency, provider coverage and wider startup payload remain open.

E-002 in [[sessions/2026-11-02-Explore-Interactions]] scopes format pagination
to its current context and request, rejects obsolete callbacks/results and keeps
automatic loading bound to the selected sort/query.3293 source tests and192
final browser checks pass. No production or native build; provider/device gates
remain independent of local controlled delayed-request evidence.

E-001 in [[sessions/2026-11-02-Explore-Interactions]] fixes collection content
updates stealing focus or restarting background isolation.3286 source tests and
162 AR/EN browser checks pass; native/live provider timing remains separate.

[[sessions/2026-12-11-Codex-UI-UX-Round-2]] verifies Explore keyboard tab
navigation, chapter focus and review character selection in local Chromium.

[[sessions/2026-10-29-Cover-Edition-Choice]] preserves provider edition/volume
metadata through the actual cover picker. Choices share the legacy cached lookup;
no new requests, identity remapping or reading-state writes. Unknown/conflicting
edition fields stay unknown. Preview/cancel/apply/reload/restore locally accepted;
live provider correctness, cloud durability and physical photo selection remain.

[[sessions/2026-10-29-UI-Foundation-Phase-Twenty]] repairs category preference
character-board media and picker ownership. Queued provider results may update
only a connected current portrait and cannot override custom art. Source lookup,
rate limiting, catalog choice and cache writes remain unchanged.2932 tests,
131 local browser cases; profile/public images and live services remain separate.

[[sessions/2026-10-29-UI-Foundation-Phase-Nineteen]] keeps legacy top-ten ranking
and cast selection while separating Remove/Edit/Retry. Closed/replaced views
reject late cast results before creating media. Category boards, profile-rated
characters and picker choices are not adopted by this batch. No real score/photo
saved;2925 tests and117 browser cases are local evidence only.

[[sessions/2026-10-29-UI-Foundation-Phase-Eighteen]] adopts managed DOM portraits
on the character rating page and current picker preview. Do not mount React
roots into these imperative cards. Keep character source choice, scores, names,
filters, custom-image precedence and guarded save behavior unchanged. Old rows
release media before filtering; close cancels pending search and nested preview.
2915 tests,119 browser cases; no image/score saved and no provider mutation.

[[sessions/2026-10-26-Work-Studio]] supersedes the connected editors' color-only
composition: status cards/checkpoints, three review views, real portrait gallery,
cover preview/apply with honest failures and a viewport-bounded action palette.
Original callbacks/ownership remain.2573 tests pass; browser AR/EN and short
viewports pass locally. No native/device/service certification or GitHub push.

[[sessions/2026-10-26-Work-Cinema]] adopts the approved dark/glass identity for
the work and its reading, review, cover and character workflows. It also repairs
work-sheet Escape and separates quick actions from chapter eligibility. A book
with Comics in its source label is no longer treated as serialized comics.
Local AR/EN browser checks pass; original data and account owners are preserved.

[[sessions/2026-10-20-Carousel-Publisher]] يضيف زرإيقاف/تشغيل ظاهرًا معحفظ
تقليل الحركة والتنقل اليدوي. يحل ملاحظةHallmark السابقة فيالمصدر والمتصفح؛
لا اعتمادشامل للوصول أوالجهاز. صورةالغلاف والهويةالبصرية محفوظتان.

[[sessions/2026-10-20-Remaining-Skills]] يقيس تصميم الاستكشاف دون تغييره؛
رصد الغلاف التلقائي بلازرإيقاف واضح،مع توقفه بعد التالي أوتقليل الحركة.
المتابعة مستقلة عن إصلاح خطأ محرر الشخصيات؛لاادعاءوصولشامل.

أحدث عرض للعمل: [[sessions/2026-10-19-Work-Experience]]؛ هوية أوضح، تبويب
مراجعات مباشر، حالة قراءة وخيارات غلاف وشخصيات متناسقة دون مخزن بيانات جديد.
[[bugs/LF-068-Review-Rating-Restore]] يحمي الرقم اليدوي عند فتح المراجعة.

[explore studio](../../modules/lorefy-explore-studio.js) ينظم رفوف الاكتشاف
واستمرار القراءة والأنواع. يعتمد على الحالة المشتركة، تفضيلات القارئ، الهوية
وسياسات الأهلية، لا كتالوج وهمي جديد. `readingSnapshot` يختار صفحات للأعمال
النصية عند توافرها، والفصول وفق البيانات؛ نسبة unknown تبقى unknown.

## العلاقات والتفاصيل

[work relations](../../modules/lorefy-work-relations.js) يستخدم AniList/MAL IDs
الصريحة، ويحتفظ بنوع العلاقة Prequel/Sequel/Source وغيرها. عنوان مشابه أو
أرقام عشوائية لا تثبت العلاقة. الكاش وtimeouts لا يجب أن يحوّلا فشل الشبكة
إلى قائمة فارغة دائمة. المؤلف يُختار حسب دور Story/Writer المدقق.

[product core](../../modules/lorefy-product-core.js)،
[chapter metadata](../../modules/lorefy-chapter-metadata.js) والتطبيق الرئيسي
تتشارك التفاصيل والتوصيات. [[systems/Catalog-Search]] يحدد هوية العمل،
و[[systems/Reading-Library]] تقدم القارئ. العرض الكبير لا يغيّر بياناته.

## الشخصيات

[[sessions/2026-10-20-Skills-Application]] يتحقق من شكل كاش الشخصيات عند
قراءته؛ المدخل المعطوب لا يوقف إعادة الجلب، وتبقى مدخلات الأعمال الصحيحة.

[[bugs/LF-084-Character-Search-Coalescing]] shares pending name-provider rows by
normalized query only. Each caller keeps its own work matching and active guard;
failure/timeout releases the query without admitting expired results to cache.

[[bugs/LF-083-Character-Discovery-Retry]] evicts rejected discovery promises so
the next explicit attempt can recover; concurrent callers and successful sources
remain shared. Domain matching and live-provider approval are unchanged.

[[bugs/LF-082-Character-Provider-Body]] bounds eighteen remaining provider JSON
reads separately from header deadlines, retaining pagination, fallbacks and
partial-cast flags. It neither aborts transport nor caps total traversal time.

[[bugs/LF-081-Character-Catalog-Taxonomy]] reuses shared work-type predicates for
bundled assets in Arabic/English and skips excluded ordinary-book downloads.

[[bugs/LF-080-Character-Catalog-Loading]] bounds bundled-script loading, releases
failed attempts for retry and isolates late callbacks before provider fallback.

[[bugs/LF-079-Character-Search-Response]] rejects invalid list/record structures
before caching; same-query retry can recover, while valid empty results still
cache normally. It is not a full-provider or bibliographic data-quality approval.

[[bugs/LF-078-Character-Search-Deadline]] bounds both headers and JSON for name
search in one ten-second budget; late data cannot populate either cache. Other
provider paths and physical-device performance remain separate acceptance.

[[bugs/LF-077-Character-Editor-Extra-Work]] removes a full catalog scan for hidden
work results and the redundant queued render after Clear. This is operation-count
acceptance, not a physical-device latency certification.

[[bugs/LF-076-Character-Search-Identity]] documents reproduced name-search leakage
across ordinary books, ambiguous titles and conflicting provider identities.
[[sessions/2026-10-19-Character-Search-Identity]] separates source acceptance from
historical Discord records and future device/provider verification.

[character system](../../modules/lorefy-character-system.js) والـcatalogs المؤجلة
يخدمان اختيار الشخصيات وتقييمها وقوائمها ومشاركتها. لا تخلط بحث شخصية ببحث
عنوان عمل، ولا تخترع صورًا أو تقييمات عند غياب المصدر.

الفحص: [explore studio](../../tests/explore-studio.test.js)،
[editorial explore](../../tests/editorial-explore.test.js)،
[work relations](../../tests/work-relations.test.js)،
[character atlas](../../tests/character-atlas.test.js)،
[character search](../../tests/character-name-search.test.js)،
[work list presentation](../../tests/work-list-presentation.test.js).

[[systems/Catalog-Search]] | [[systems/Reading-Library]] |
[[systems/Language-Media]] | [[08-Feature-Router]]

- [[bugs/LF-032-Editorial-Detail-Synopsis]]: استُكملت أوصاف ثلاثة أعمال AR/EN من الناشر؛ العينة لا تغلق جودة بقية الكتالوج. [[sessions/2026-10-17-Editorial-Detail-Synopsis]]

- [[bugs/LF-047-Source-Summary-Batch]]: أوصاف AR/EN موثقة لكتاب الفيزياء الفلكية ورواية فارس بلا وجود وكوميكس Nimona؛ [[sessions/2026-10-17-Source-Summary-Batch]]. بقيّة العينة والأغلفة والطبعات والحقوق منفصلة.

- [[bugs/LF-049-Travel-Fiction-Summaries]]: ثلاثة أوصاف AR/EN أخرى للرحلات والرواية والمذكرات المصورة؛ [[sessions/2026-10-17-Travel-Fiction-Summaries]]. جزء runtime المتأثر فقط حُدث مع بقاء الهوية والعدد والحقوق كحدود منفصلة.

- [[bugs/LF-050-Book-Sample-Summaries]]: أوصاف موثقة للكتب الـ18 المتبقية؛ جميع كتب العينة الـ24 لها AR/EN، و36 صفحة/لغة مفحوصة؛ [[sessions/2026-10-17-Book-Sample-Summaries]]. أدوار المساهمين والطبعات والحقوق منفصلة.

- [[bugs/LF-051-Novel-Sample-Summaries]]: أوصاف موثقة للروايات الـ18 المتبقية؛ جميع روايات العينة الـ23 لها AR/EN، و36 صفحة/لغة مفحوصة؛ [[sessions/2026-10-17-Novel-Sample-Summaries]]. حفظ هوية العمل والطبعة والتقدم، مع بقاء الحقوق والمراجعة الببليوغرافية منفصلتين.

- [[bugs/LF-052-Comic-Sample-Summaries]]: استُكملت أوصاف الكوميكس الـ21 المتبقية؛ جميع كوميكس العينة الـ24 لها AR/EN، مع 42 صفحة/لغة وفصل وصف المجلد الثاني عن العدد الثاني؛ [[sessions/2026-10-17-Comic-Sample-Summaries]]. مصدر Peanuts فهرس Open Library، لا تحقق ناشر؛ حقوق الصور والطبعات مستقلة.

- [[bugs/LF-053-Catalog-Search-Retry]]: فشل الفهرس أو جزء نتائج لا يتحول إلى «لا توجد نتائج»؛ زر retry يعيد نفس البحث والنوع، والأجزاء الناجحة تبقى محملة؛ [[sessions/2026-10-18-Catalog-Search-Retry]]. لا تصحيح إملائي أو اختبار مزود/جهاز حي ضمن هذه الدفعة.


- [[sessions/2026-10-21-UIUX-Story]]: تطبيق UI/UX Pro Max على نبذة العمل: نص16px، مصدر نصي/كائن، توسعة عند تجاوز3أسطر مع ARIA و44px. نجحت2345اختبارات كاملة و12حالة متصفح AR/EN وdark/light وتكبير200%؛ بيانات المستخدم مطابقة. الجهاز وVoiceOver مستقلان.


- [[sessions/2026-10-21-Story-Source-Hidden-Humanizer]]: قرار المالك الحالي يحذف عرض مصدر النبذة من كل الأعمال، مع إبقاء النص والبيانات الفنية والتوسعة. Humanizer على رسالة المراجعات الفارغة فقط. يلغي عرض الرابط المضاف في جلسة UIUX-Story.


- [[sessions/2026-10-21-Impeccable-Reader-Filters]]: Impeccable polish لمجموعة القراء/المراجعات: اسم AR/EN وaria-pressed وخيار نشط واضح مع focus. 2345اختبارًا و32حالة تفاعل على8صفحات؛ النبذات والبيانات المحفوظة مطابقة، والمصدر غير ظاهر. لا اعتماد للجهاز.


- [[sessions/2026-10-21-Ponytail-Empty-Facts]]: تطبيق Ponytail بقاعدة CSS واحدة لإخفاء شريط بيانات العمل الفارغ وإظهاره تلقائيًا عند وصول metadata؛33اختبارًا مرتبطًا و8حالات متصفح. النبذات والبيانات الشخصية وقراءة metadata محفوظة.


- [[sessions/2026-10-21-Hallmark-Chapter-Hierarchy]]: Hallmark لتسلسل عنوان الفصل: رقم أوضح عند غياب الاسم، تحميل هادئ، والعنوان الحقيقي محفوظ، مع الاحتفاظ بالمخزن المعروف عند فشل الطلب.2348اختبارًا و16حالة متصفح وحالتاQA معزولتان؛ لا تغيير للنبذات أو المصدر أو الحفظ.

[[sessions/2026-10-21-Local-UI-Review]]: six local UI changes for owner testing; direct drag/pinch photo framing supersedes sliders. Explicitly uncommitted.

[[sessions/2026-10-21-Explore-Refinement]] supersedes the initial local review section paging/filter layout: centered type labels, on-demand independent section pages and compact filters. Uncommitted.

[[sessions/2026-10-21-Trim-Explore]]: owner-selected smaller Explore row set; short reads retained, overlapping themed rows removed. Local review.

Type-page search now connects its selected format to the existing debounced online lookup and tracks pending/error states. Golden Son by Pierce Brown verified through Novel search and work detail; 53 focused checks. [[sessions/2026-10-21-Format-Search-Online]].

2026-11-11: [[sessions/2026-11-11-Work-Lootd]] separates work identity/source score
from the owner's reading log and latest valid review. Status/progress/actions use
the existing stores; no invented percentage for unknown totals. Reader/review
content precedes chapters, desktop has a log column and secondary command labels
remain visible on small phones. Full3510 and local AR/EN/theme checks pass;
physical-device/provider acceptance remains independent. Cachev709, no build.

[[sessions/2026-11-11-Work-UI]] supersedes the v709 mobile box/segmented-tab
presentation with clearer byline/metrics and unframed reading controls, single
progress summary and underline content tabs. Existing reading/zero-rating stores
and editors remain. Full3512 and actual browser AR/EN/theme cases; cachev710.


2026-10-21: [[sessions/2026-10-21-Search-Audit]] repairs main All-format online lookup and isolates People/Lists from catalog listeners; 234 focused checks, browser result evidence, and five matching installed simulator assets. Live directory/provider coverage remains separate. No commit or push.

2026-11-24 (local only): Explore returns from a work with the same format filters, sort, scroll position and expanded search window. Applied status and genre filters can be removed above the results. Browser regression: `qa/explore-return-browser.cjs` (Arabic 320px, English 390px). No live service or native-device verification.

2026-12-01 (local only): [[sessions/2026-12-01-Apple-Work-Detail]] replaces the force-dark work layout and duplicate review navigation. Work tabs keep their order and reveal the active section; the Chapters tab is driven by the catalog context rather than synthesized chapter data. Existing reading and review stores are unchanged.

2026-12-03 (local only): cozy pass on Explore and Search. «قد يعجبك» is now an editorial card (`pick()`/`pickMeta()` in [explore studio](../../modules/lorefy-explore-studio.js)): a tilted lead pick with a «لأنك تحب …» chip from the taste genres, then two quieter rows. The first genre shelf gets the «من أنواعك المفضلة» eyebrow; an empty short-reads shelf is a card (`lf-explore-short-cta`), not a line of text. Search before typing shows recent searches as chips (`lf-explore-recent-chip`) and «تصفّح حسب النوع» format chips that open the format page. Styles: [discovery cozy](../../styles/lorefy-discovery-cozy.css). Decision: new class names only, because the layered cinema rules use `!important`, which an unlayered rule cannot beat; `lf-cover-card` is avoided on picks because global rules fix its width. Browser check: headless Chromium 390px, Arabic dark and English light. No device check.

2026-12-03 (local only): Explore UI/UX audit (375px, AR/EN, dark/light). Fixes: a format card on «الأنواع» skips a representative whose displayed cover is only the generated `data:` placeholder and shows the icon tile instead of «لا يوجد غلاف» (first load holds 2 of 209 parts and its web novels have Royal Road covers, which `LorefyCoverAPI.primary` withholds); Explore sheets, the full-screen shelf, its header and close button, taste labels and filter selects follow the palette in [custom glass](../../styles/lorefy-custom-glass.css), since in light themes the title took dark ink on a dark sheet; chosen taste labels are highlighted; eyebrow and «لأنك تحب» chip are footnote (13px) instead of caption (11px); the heading focused after «إلغاء» shows no ring (`@layer lorefy-explore-cinema` block in [discovery cozy](../../styles/lorefy-discovery-cozy.css)). Decision: rules that restyle existing cinema classes must sit in the `lorefy-explore-cinema` or `lorefy-custom-glass` layer; an unlayered `!important` loses. 235 focused tests pass; browser evidence local only, no device check.

2026-12-03 (local only): Apple-style Explore in [explore apple](../../styles/lorefy-explore-apple.css) and [explore studio](../../modules/lorefy-explore-studio.js). Large title with a sticky small-title material bar (`lf-explore-navbar`, shown by `data-scrolled` once the header has scrolled away); a taller «اختيار اليوم» card that crossfades, turns with a horizontal swipe (pointer events; the tap ending a swipe is swallowed) and has pager dots; cover rails snap and press; «الأنواع» and publisher cards are colour tiles with the cover tilted out of the corner; a grid/list switch on format pages, search results and «عرض الكل» sheets, saved in `localStorage` `lorefy.explore.view.v1`, with type · year · rating rows in list view. Decisions: the file is `@layer lorefy-custom-glass` with `#root .lf-explore-cinema` selectors, because that is the earliest layer Explore's `!important` rules use (custom properties need `!important` too, or a later layer's normal value wins); segmented controls reuse the shared sliding thumb in `lorefy-ios-controls.css` through `--ios-segment-*`, not a second thumb; view state is module state plus the existing revision setter, because tests address Explore's hooks by position; the bar's sticky offset mirrors the cinema top padding (nc-top + 20px, or + 4px with the featured card). Tests: swipe direction per language and the sheet's view switch in `tests/explore-carousel-control.test.js`. Browser: 375px AR dark and EN light, tablet frame. No device check.

2026-12-03 (local only): Explore views and moods in [explore studio](../../modules/lorefy-explore-studio.js) and [explore apple](../../styles/lorefy-explore-apple.css). The view button now steps grid → list → covers (`VIEWS`, still `lorefy.explore.view.v1`; `is-covers` hides captions, `auto-fill` columns of 76px so a phone shows four and the desktop phone frame does not squeeze them). «حسب مزاجك» follows the first shelf on «تصفّح»: eight `MOODS` tiles (genre sets, e.g. dark = Horror/Psychological/Supernatural/Vampires) open a shelf sheet through `sectionWorks('mood-…')` with the usual pager; «فاجئني» opens a random work from the first 120 of `sectionWorks('for-you')` (never one already in the library). Mood genres were picked from the genre counts of the loaded catalog; a mood with no matching works shows an empty sheet. Tests: [carousel control](../../tests/explore-carousel-control.test.js). Browser-checked at 390/320 and 820 (the desktop phone frame), AR dark and EN light; not checked on an iOS device.

- [[sessions/2026-12-05-Audit-Privacy-Fixes#2026-12-20 · Beta reports|Beta reports 2026-12-20]] · Dated ongoing manga counts and retryable review character lookups.
