---
kind: system
status: source-reviewed
date: 2026-10-14
aliases: ["بحث", "كتالوج", "نتائج", "catalog", "search", "worker"]
---

[[sessions/2026-11-13-Search-Format-Idle]] connects blank-query suggestions to the
selected format and advanced filters, requesting only its initial format plan.
Clearing the title retains the format; return navigation/reset are verified.
Typed search, provider cancellation and People/Lists remain separate.

[[sessions/2026-11-10-Explore-Lootd]] keeps search from fetching unrelated format
bootstrap parts, cancels short queries, and connects global More to remaining
matching shards. Existing index, progressive providers, identity and retry
contracts remain. Full3480/browser pass; no service deployment or native build.

[[sessions/2026-11-10-Demand-Arabic-Synopses]] removes the timed whole-map
synopsis download, preserving all entries in exact demand shards. Search aliases
are separate and unchanged. Full3445/local search/detail pass;45.98% less decoded
startup-session JS is not a claim of faster first paint or real-device latency.

[[sessions/2026-11-01-Image-Delivery]] repairs local MangaDex TLS502s using OS
trust with verification retained, restores Kitsu/RanobeDB host parity and local
media routing. Real images decoded across eight format samples; provider latency
still varies (one Open Library request10.27s), not a universal fast-image SLA.

[[sessions/2026-11-01-Identity-Text-Work]] adds bounded exact-string normalization
reuse, preserving Unicode and identity/alias output.3153 tests/8 browser checks;
1322-record cold median29.06 to25.68ms. Full startup still not claimed optimized.

[[sessions/2026-11-01-Catalog-Classification-Work]] removes duplicate content
classification per uncached record without changing policy.1322 real records:
45.56 to27.36ms median, half the normalizations, identical results;3145 tests,
44 actual-app browser checks. This is not a full-app latency claim.

[[sessions/2026-10-30-Search-Audit]] removes repeated fallback downloads,
queued obsolete scans, hidden rankings and fullcache reads; aliases, source types,
Unicode/page-size keys and partial failures are repaired. Actual browser found
and verified All/الكل event canonicalization.3111 full tests/8format browser;
11valid public API probes, Googlequota unresolved. Cold675.32→303.80ms and
broadranking386.78→54.42ms are localCPU evidence; native delivery, stalledshard,
optionalproduction sources and peak-load/dataquality gates remain separate.
# الكتالوج والبحث

[[sessions/2026-12-14-Interface-Audit]] verifies a failed [bundled catalog](../../modules/lorefy-api-catalog.js) is retried on the next load. The current batch stays on the configured expansion endpoint if available. [Routing tests](../../tests/catalog-open-routing.test.js) also cover invalid payloads on a packaged client. [Scheduled checks](../../modules/lorefy-catalog-updater.js) use the freshness interval only for successful updates.

[[sessions/2026-11-13-Comics-Coverage]] adds2,000 CC0 series metadata records in
new lazy parts and a scoped comic pass in All search. A queued Explore return
can no longer cancel newer typed input. Original163 compact shards are unchanged;
unknown media/ratings/totals remain unknown. Optional production sources still gated.

[[sessions/2026-11-01-Smooth-Runtime]] S-001 bounds memoization of pure cover URL
validation/edition keys; rights/proxy routing remains live. Identical-output CPU
microbenchmark54.03 to11.09ms,3240 tests and28 browser checks. Not network timing.

[[sessions/2026-10-29-Search-Performance]] removes the delayed search-helper
chain and slowest-provider publication barrier, aborts obsolete input requests,
prioritizes early book coverage and reuses multilingual normalized fields.
2990 tests and local AR/EN browser checks pass.121920-record cold search
1696.33→789.07ms; controlled first-result1416→85ms. Worker/cache/native-web
asset versions are synchronized; installed native delivery and device timing
remain separate. This supersedes the prior unmeasured search-performance status.

[[sessions/2026-10-29-Search-Edition-Groups]] adds search-only display groups,
not identity merges. Retain Google subtitle/publisher/language/publicationDate;
old records without known subtitle stay separate. Exact literary type/title/
author/subtitle or explicit Open Library work linkage only, excluding ambiguous
volumes/issues/adaptations. Frozen chooser retains original record IDs. Query/
owner/filter context bounds stable group order and representative.2963 tests,
99 local fixtures; live provider/native acceptance and F07 remain separate.

[[sessions/2026-10-29-UI-Foundation-Phase-Seventeen]] adopts the Work hero image
without changing source choice, gradient, crop or navigation. A missing image
does not disable Work identity or review entry. No provider/catalog mutation;
edition grouping and real-service acceptance stay open.6 unchanged geometry
configurations,107 controlled browser cases across new and regression paths.

[[sessions/2026-10-29-UI-Foundation-Phase-Sixteen]] adopts Explore featured
artwork/poster and format art without changing source choice, ranking, filters
or library edits. Missing art retains navigation; title clicks still choose
formats. Late/cancelled artwork from an old pick cannot fail the next pick.
2900 full tests,54 browser cases; no provider or edition-grouping acceptance.

[[sessions/2026-10-29-UI-Foundation-Phase-Thirteen]] opts Explore result/rail/
collection item covers into managed loading/error/missing display. Retry is a
sibling of Open work and cannot accidentally navigate. Original IDs/queries/
ranking/provider behavior remain unchanged.2874 full tests/43 browser cases;
actual provider availability and edition grouping are not certified.

[[sessions/2026-10-28-UI-Foundation-Phase-Twelve]] refines search/collection
byline display only:12px/two relative lines, full tooltip and accessible
title-plus-author/source label. Metadata-only attribution remains its catalog
source, not an invented author. Ranking, query lifecycle, IDs, callbacks and
provider logic unchanged.48 browser cases/2859 full tests; edition grouping and
shared cover failure/retry remain separate.

[[sessions/2026-10-26-Explore-Types-Search]] redesigns the eight format tiles and
search in the selected glass identity. Exact/alias relevance, combined filters,
36-result paging, explicit error states and private owner-scoped session history
extend existing search; My lists remains owner-only. Local browser checks pass;
production availability/quota and native performance remain separate gates.

[[sessions/2026-10-26-Explore-Immersive-Reference]] follows the owner's selected
image: backdrop behind Explore controls, real featured poster/Add and three
recommendation previews, with full collections preserved.2541 source tests pass;
AR/EN320/390/768 browser checks completed locally. No service or billing change.

[[sessions/2026-10-26-Explore-Cinema]] applies the approved glass/cinematic design
locally to Explore, preserving catalog/search contracts. It separates global and
format input identity and fixes sheet/nav layering.30 responsive browser cases;
full2537 source tests pass. Real backend search remains a separate service check.

[[sessions/2026-10-26-Open-Catalog]] adds bounded BookBrainz/Wikidata/GCD to
Open Library in existing search. Identity scopes and source/license attribution
are retained; missing works use explicitly local drafts. Production gateway,
accounts and authenticated submission remain gates. Local server:8796.

[[sessions/2026-10-20-Publisher-Index]] يكمل58نبذة فيفهرس الناشر:
29جديدة،منها27فيالمكتبةالعربية،فانخفض نقصنبذها1217إلى1190؛واثنتان
فيشارد160المؤجل. لا تغييرIDs أوكتالوجخام أوبياناتالقارئ.1206سجلات
ذاتنواقص فيقائمةخارجية تفرق المصدرغيرالمفحوص عنالمفقود والمحجوبالمرصود.

[[sessions/2026-10-20-Carousel-Publisher]] يملأ3نبذ فارغة عبرالتصحيحات
الموجودة معروابط الناشرومطابقة العنوان/المؤلف/النوع.1220ناقصة أصبحت1217
فيعينة1246سجلًا عربيًا بعدالتصحيح؛لا تغييرللشاردات أوIDs أوالسنوات أوالتقييمات.

[[sessions/2026-10-20-Remaining-Skills]] يدقق1246سجلًا عربيًا محليًا:
1220بلا نبذة و1167بلا مرجعغلاف. محاولاتOpenLibrary محجوبة/مهلة؛
لم تستورد بيانات ولم تثبت غيابها لدىالمصدر؛ لا دمج بالعنوان أوتقييمات مخترعة.

## التدفق

[[bugs/LF-074-Author-Query-Corrections]] adds sourced author aliases and bounded
two-word typo suggestions for longer queries; exact matching and edition identity
remain authoritative. [[sessions/2026-10-19-Author-Query-Corrections]].

[خطة التحميل](../../modules/lorefy-catalog-plan.js) تختار أجزاء البدء من نوع
العمل/هويته؛ [loader](../../modules/lorefy-catalog-loader.js) يحمل أجزاء أخرى
عند الطلب. [عامل البحث](../../modules/lorefy-catalog-search-worker.js) يستخدم
فهرس الاكتشاف الأصغر، ثم تُحمّل أجزاء الأعمال المطابقة. العرض الإضافي لا
يعني أن كل البيانات موجودة منذ البدء. [CATALOG_LOADING](../../docs/CATALOG_LOADING.md)
شرح المصدر؛ عدد الأجزاء فيه تاريخي، لا عدد يُنسخ إلى كل تقرير جديد.

## هوية وسياسة

- [identity](../../modules/lorefy-catalog-identity.js) يميّز IDs والنسخ؛ العنوان المتشابه ليس نفس العمل.
- [policy](../../modules/lorefy-catalog-policy.js) و[taxonomy](../../modules/lorefy-comics-taxonomy.js) يحددان الأهلية والنوع.
- [bibliographic overrides](../../modules/lorefy-bibliographic-overrides.js) تعديلات مدققة، لا تخمين مؤلف أو تقييم.
- [detail cache](../../modules/lorefy-catalog-detail-cache.js) غير سجل تقدم المستخدم.
- [API catalog](../../modules/lorefy-api-catalog.js) و[data proxy](../../modules/lorefy-data-proxy.js) مسارات قائمة؛ لا تنشئ كتالوجًا موازيًا.
- غياب/فشل الفهرس يجب أن يظهر كفشل قابل للتعامل، لا صفر نتائج موثوق.

## أدوات وطرق التحقق

[build-runtime-catalog](../../tools/build-runtime-catalog.js)،
[build-search-index](../../tools/build-catalog-search-index.mjs)،
[catalog-demand-loading](../../tests/catalog-demand-loading.test.js)،
[catalog-search-recovery](../../tests/catalog-search-recovery.test.js)،
[catalog-identity](../../tests/catalog-identity.test.js)،
[catalog-content-policy](../../tests/catalog-content-policy.test.js).

الفهرس المعرفي لا ينسخ الأوصاف أو آلاف الأغلفة والبيانات؛ راجع مصدرها عند
مهمة تعديلها. تشغيل أدوات import/refresh الكبيرة ليس خطوة تنظيف عامة.

[[systems/App-Boot]] | [[systems/Explore-Works]] |
[[systems/Reading-Library]] | [[11-Organization-Plan]]

- [[bugs/LF-043-Search-Alias-Refresh]]: تحديث محتوى الأسماء البديلة في الفهرس compact مع بقاء هوية الطبعة؛ [[sessions/2026-10-17-Search-Alias-Refresh]]. تصحيح الأخطاء الإملائية وفشل المزوّد ما زالا مستقلين.

- [[bugs/LF-047-Source-Summary-Batch]]: أوصاف AR/EN موثقة لكتاب الفيزياء الفلكية ورواية فارس بلا وجود وكوميكس Nimona؛ [[sessions/2026-10-17-Source-Summary-Batch]]. بقيّة العينة والأغلفة والطبعات والحقوق منفصلة.

- [[bugs/LF-048-Test-Preparation-Isolation]]: اختبار إعدادات native ينفذ projection المحدود دون تجهيز المشروع أو توليد الكتالوج؛ [[sessions/2026-10-17-Test-Preparation-Isolation]]. فحص parity الفعلي باقٍ.

- [[bugs/LF-049-Travel-Fiction-Summaries]]: ثلاثة أوصاف AR/EN أخرى للرحلات والرواية والمذكرات المصورة؛ [[sessions/2026-10-17-Travel-Fiction-Summaries]]. جزء runtime المتأثر فقط حُدث مع بقاء الهوية والعدد والحقوق كحدود منفصلة.

- [[bugs/LF-050-Book-Sample-Summaries]]: أوصاف موثقة للكتب الـ18 المتبقية؛ جميع كتب العينة الـ24 لها AR/EN، و36 صفحة/لغة مفحوصة؛ [[sessions/2026-10-17-Book-Sample-Summaries]]. أدوار المساهمين والطبعات والحقوق منفصلة.

- [[bugs/LF-051-Novel-Sample-Summaries]]: أوصاف موثقة للروايات الـ18 المتبقية؛ جميع روايات العينة الـ23 لها AR/EN، و36 صفحة/لغة مفحوصة؛ [[sessions/2026-10-17-Novel-Sample-Summaries]]. حفظ هوية العمل والطبعة والتقدم، مع بقاء الحقوق والمراجعة الببليوغرافية منفصلتين.

- [[bugs/LF-052-Comic-Sample-Summaries]]: استُكملت أوصاف الكوميكس الـ21 المتبقية؛ جميع كوميكس العينة الـ24 لها AR/EN، مع 42 صفحة/لغة وفصل وصف المجلد الثاني عن العدد الثاني؛ [[sessions/2026-10-17-Comic-Sample-Summaries]]. مصدر Peanuts فهرس Open Library، لا تحقق ناشر؛ حقوق الصور والطبعات مستقلة.

- [[bugs/LF-053-Catalog-Search-Retry]]: فشل الفهرس أو جزء نتائج لا يتحول إلى «لا توجد نتائج»؛ زر retry يعيد نفس البحث والنوع، والأجزاء الناجحة تبقى محملة؛ [[sessions/2026-10-18-Catalog-Search-Retry]]. لا تصحيح إملائي أو اختبار مزود/جهاز حي ضمن هذه الدفعة.

- [[bugs/LF-054-Catalog-Search-Deadline]]: مهلة محدودة لـWorker وفهرس البحث البديل، مع إلغاء الطلب وإهمال رسائل Worker القديم؛ [[sessions/2026-10-18-Catalog-Search-Deadline]]. تعليق raw shard وتصحيح الإملاء والمزوّد والجهاز بوابات مستقلة.

- [[bugs/LF-055-Catalog-Shard-Deadline]]: جزء كتالوج صامت يحرر طابور التحميل بعد مهلة؛ retries معزولة عن callbacks القديمة، مع إبقاء تحميل الأجزاء الناجحة؛ [[sessions/2026-10-18-Catalog-Shard-Deadline]]. ليست مهلة إجمالية لكل الكتالوج أو اعتماد أداء الجهاز.

- [[bugs/LF-056-Search-Field-Lifecycle]]: كتابة البحث لا تُفقد عند تحديث النتائج، مع اتجاه النص التلقائي وزر مسح مسمّى يعيد التركيز؛ [[sessions/2026-10-18-Search-Field-Lifecycle]]. محرر المفضلة الحالي حقل مستقل؛ استكمل [[bugs/LF-057-Editor-Search-Direction]] اتجاهه.

- [[bugs/LF-057-Editor-Search-Direction]]: اتجاه بحث مفضلة الأعمال والشخصيات يتبع النص في الواجهتين؛ 8 حالات متصفح و110 اختبارات مرتبطة؛ [[sessions/2026-10-18-Editor-Search-Direction]]. لا تغيير للترتيب أو الحفظ.

- [[bugs/LF-058-Search-Typo-Suggestions]]: اقتراحات عناوين AR/EN لتعديل حرف واحد، يختارها القارئ دون دمج الطبعات؛30حالة جديدة و131مرتبطة و1949كاملة و6حالات Chrome؛ [[sessions/2026-10-18-Search-Typo-Suggestions]]. «الكل» العربي يحتاج إصلاحاً منفصلاً؛ لا اعتماد جهاز أو مزود حي.

- [[bugs/LF-059-All-Format-Search]]: فلتر All/الكل يبحث في الأنواع الثمانية بدلاً من سقوط العربية إلى Manga؛11حالة جديدة،179مرتبطة،1960كاملة و4حالات Chrome؛ [[sessions/2026-10-18-All-Format-Search]]. بداية التصفح وقيود النوع المحدد محفوظة.

- [[bugs/LF-065-Runtime-Cleanup]]: ملخص كتالوج2,991 بايت وتحميل فهرس المعرّفات عند الحاجة،مع إزالة كود اختصار متقاعد وتنسيقاته وتوثيق المسؤوليات؛موارد بداية الرئيسية أقل29.06% في Chrome المعزول؛15 اختبارًا جديدًا،180مرتبطة و2091كاملة؛ [[sessions/2026-10-18-Runtime-Cleanup]]. حجم التثبيت وFPS والجهاز والخدمة مستقلان.

Type-page search now connects its selected format to the existing debounced online lookup and tracks pending/error states. Golden Son by Pierce Brown verified through Novel search and work detail; 53 focused checks. [[sessions/2026-10-21-Format-Search-Online]].


2026-10-21: [[sessions/2026-10-21-Search-Audit]] repairs main All-format online lookup and isolates People/Lists from catalog listeners; 234 focused checks, browser result evidence, and five matching installed simulator assets. Live directory/provider coverage remains separate. No commit or push.

[[sessions/2026-10-29-Jikan-Retirement]]: the maintainer confirms public Jikan shutdown on October 1. Tenrai-compatible source routing and legacy gateway v14 replace dead lookups while preserving MAL IDs; 365 focused checks and real browser cast retrieval pass. This enriches characters/covers/chapters; main search aggregation remains separate.

2026-12-03: [خطة توسيع وتنظيف الكتالوج](../../docs/CATALOG_EXPANSION_PLAN_2026-12-03.md): فحص 123,920 سجلًا (56 كتابًا/رواية/كوميكس فقط مؤهلة للاستكشاف، 5,797 نبذة قالبية، بيانات شعبية مختلقة، تكرار، مصادر قرصنة) ومصادر مجانية بلا مفتاح مفحوصة. خطة فقط؛ لم يتغير أي سجل.

2026-12-03 (تنفيذ المرحلة 0، جزئي): المانها الصينية صار نوعها «مانها» منفصلًا عن المانهوا الكورية؛ «مانهوا صيني/صينية» و«Manhua» أسماء بديلة مقبولة في [quality](../../uploads/lorefy-catalog-quality.js) و[build](../../tools/build-runtime-catalog.js) وخرائط الواجهة. الحالة المجهولة («مستوردة»، undefined) صارت فارغة بدل «مكتملة»؛ weeklyReads/listAdds صفر دائمًا؛ تقييمات mal-/anilist- بلا مصدر نُسبت للمصدر (مطابقة لعينة: Monster 9.15/2)، وتقييمات n-/wn-/fwn-featured المختلقة حُذفت. [policy](../../modules/lorefy-catalog-policy.js) يقبل كتب/روايات/كوميكس لها غلاف ومواضيع موثقة بلا موضوع جنسي أو للبالغين: المؤهل للاستكشاف ارتفع من 87 إلى ~65 ألف. اختبار: [catalog-cleanup](../../tests/catalog-cleanup.test.js). باقٍ من المرحلة 0: دمج المكرر، الأغلفة الخطرة (FreeWebNovel/جرير/MAL)، حالات chapter-metadata الخام مثل «On Hiatus».

2026-12-03 (المرحلة 0: دمج المكرر): [identity](../../modules/lorefy-catalog-identity.js) يطابق العناوين دون «The/A/An» والمسافات والترقيم، ويطوي العلامات اللاتينية (Itō = Ito)، ويحذف ملاحظات الأقواس من اسم المؤلف («Atto (Mangaka)»، «Pengki (펭키)»)، ويقبل الأحرف الأولى (C. Bloom = Clive Bloom؛ Alan Moore ≠ John Francis Moore) والأسماء بلا مسافات (Saeki-san = Saekisan). في المانجا/المانهوا/المانها/اللايت والويب نوفل/الكوميكس: نفس المؤلف الكامل والعنوان عمل واحد مهما اختلفت السنة (سنوات الإصدار المختلفة للكوميكس تبقى منفصلة)؛ الكتب والروايات تبقى بنافذة 3 سنوات لأن «Poems» لنفس المؤلف بسنوات مختلفة مجموعات مختلفة. النتيجة: 432 سجلًا دُمج في 421 مجموعة (فحص 125 مجموعة بأسماء عائلة مختلفة كلها صحيحة)، والمعرّفات القديمة تبقى أسماء بديلة. الكيانات المختلفة في Wikidata والعناوين المتشابهة لمؤلفين مختلفين (~2,950 مجموعة) لا تُدمج. العناوين العامة مثل «Bestsellers» كتب حقيقية لم تُحذف. الثبيت 20261203-catalog-dedupe-v1. اختبار في [catalog-identity](../../tests/catalog-identity.test.js). حد معروف: مجموعات العنوان الأكبر من 32 سجلًا لا تقارن الأحرف الأولى.

2026-12-03 (المرحلة 0: الأغلفة الخطرة): FreeWebNovel موقع قرصنة؛ [quality](../../uploads/lorefy-catalog-quality.js) يحذف غلافه واسم المنصة ونبذته القالبية ويبقي الحقائق (العنوان، المؤلف، عدد الفصول)، و1,450 ويب نوفل صارت بلا غلاف. حُذف freewebnovel.com من قائمة مضيفي الصور في [cover-api](../../modules/lorefy-cover-api.js) و[api-server](../../tools/lorefy-api-server.js)؛ بوابة Supabase lorefy-public ما زالت تسمح به وتحتاج نشرًا بإذن. أغلفة MAL/جرير/FreeWebNovel تُستبدل بغلاف آمن من نفس العمل (AniList ثم MangaDex ثم Open Library) في mergeRecord وقت التشغيل، وفي [build-runtime-catalog](../../tools/build-runtime-catalog.js) وقت البناء لأن أغلب السجلات تصل للتطبيق سجلًا سجلًا بلا دمج: أغلفة MAL انخفضت من ~4,050 إلى 2,850. جرير: عينة 40 عنوانًا على Open Library أعطت غلافين فقط (~5%)، فقرر المالك (2026-12-03) حذفها: صور متجر جرير تُحذف في quality وفي البناء، وحُذف ak-asset.jarir.com من مضيفي الصور في cover-api وapi-server (بوابة Supabase ما زالت تسمح به). النتيجة: 2,811 عمل جرير بالغلاف الافتراضي وخرجت كلها من اقتراحات الاستكشاف (شرط الغلاف) مع بقائها في البحث. الثبيت 20261203-catalog-covers-v2.

2026-12-03 (المرحلة 0: حالات النشر، آخر بنود التنظيف): حالة chapter metadata في [lorefy-chapter-overrides](../../uploads/lorefy-chapter-overrides.js) لا تُعرض بنفسها؛ الواجهة تقرأ work.st. صار statusFor في [quality](../../uploads/lorefy-catalog-quality.js) يأخذ حالة مزوّد موثوق (MyAnimeList/AniList/الناشر، لا FreeWebNovel) من بيانات الفصول قبل حالة الكتالوج، و«On Hiatus» = «متوقفة». عامل الكتالوج لا يحمّل بيانات الفصول، لذلك [build-runtime-catalog](../../tools/build-runtime-catalog.js) يخبز الحالة في ملفات التشغيل. النتيجة: 165 عملًا كانت حالتها فارغة صارت معروفة (Vagabond متوقفة، Monster مكتملة، Berserk وOne Piece مستمرة). روابط FreeWebNovel في بيانات الفصول (1,436) لا تُعرض ولا تُحمّل. الثبيت 20261203-catalog-status-v1. المرحلة 0 مكتملة.

2026-12-03 (المرحلة 1، الدفعة الأولى: سلاسل الفانتازيا والخيال العلمي): [import-wikidata-series](../../tools/import-wikidata-series.cjs) يجلب من Wikidata (CC0) الروايات ذات النوع فانتازيا/خيال علمي والمنتمية لسلسلة برقم ترتيب (P179 + P1545)، مع جوائز Hugo/Nebula/World Fantasy/Locus/Clarke والعناوين العربية، وأغلفة Open Library (يتبع تحويلات أعمال OL المدمجة). يطابق الكتالوج بمعرّف OL ثم العنوان والمؤلف؛ يستبعد الأفلام والحلقات والطبعات ومجلدات المانجا واللايت نوفل («…, Volume N» أو ما يطابق عملًا في المانجا/المانهوا/المانها/اللايت والويب نوفل) وما يطابق كوميكس موجودًا. النتيجة: 2,767 رواية جديدة (الأجزاء 171–180، 1,607 منها بغلاف ومؤهلة للاستكشاف)، 779 سلسلة مرتبة، 95 عملًا حائزًا على جوائز، 144 عنوانًا عربيًا. [lorefy-series-catalog.js](../../uploads/lorefy-series-catalog.js) (352KB) يُحمَّل عند فتح صفحة كتاب/رواية فقط عبر [book-series](../../modules/lorefy-book-series.js): قسم «السلسلة» في تبويب «ذات صلة» بالترتيب مع «هذا الجزء» و«التالي»، والجوائز، ويتعرف على النسخ المنسقة «Mistborn: The Final Empire» بالعنوان والمؤلف. [work-relations](../../modules/lorefy-work-relations.js) يفوّض إليه حين لا يوجد معرّف AniList. [build-runtime-catalog](../../tools/build-runtime-catalog.js) يخبز awards وseriesFirst والعنوان العربي، ويكتب [lorefy-book-shelves.json](../../uploads/lorefy-book-shelves.json) (78 عملًا) لأن الاستكشاف يحمّل أجزاء قليلة؛ [explore-studio](../../modules/lorefy-explore-studio.js) يضيف رفّي «سلاسل تبدأها من الجزء الأول» (تتقدم السلاسل الحائزة على جوائز؛ الطول وحده يقدّم سلاسل Star Trek/Doctor Who) و«روايات حائزة على جوائز». بعد الاستيراد: build-runtime-catalog ثم catalog:search-index ثم build-arabic-enrichment ثم نسخ المرايا. الثبيت 20261203-book-series-v1. اختبار: [book-series](../../tests/book-series.test.js).

- 2026-12-03 المرحلة 1 دفعة 2: [import-openlibrary-popular](../../tools/import-openlibrary-popular.cjs) (`--fetch` لقطة بحث Open Library CC0، ثم `--input`) يضيف 1,430 رواية (الأجزاء 181–185) من الأكثر طبعات وأكثر قراءة 2015–2026 في الفانتازيا والخيال العلمي والرعب والرومانسية والغموض. يُستبعد: ما بعد 2021 دون طبعات ≥3 وقرّاء (سياسة الذكاء الاصطناعي)، الكوميكس والروايات المصورة، الشعر والمسرح وغير الخيالي، العناوين غير اللاتينية/العربية. التقييم فقط مع ≥25 تقييمًا وrSrc «Open Library». نتائج Gutenberg وحدها لا تضيف أعمالًا بل تربط الموجودة: [lorefy-free-reads.js](../../uploads/lorefy-free-reads.js) (239 عملًا → أصغر رقم Gutenberg). `FreeRead` في [book-series](../../modules/lorefy-book-series.js) يعرض «اقرأ مجانًا · Project Gutenberg» تحت القصة في نظرة عامة ([lorefy-app](../../uploads/files/lorefy-app.js)). البناء يخبز `gutenberg` ويضيف رف «كلاسيكيات تقرأها مجانًا» (روايات فقط) إلى ملف الرفوف. الثبيت حينها 20261203-free-reads-v1.

- 2026-12-03 المرحلة 2 دفعة 1 (الكوميكس): [import-wikidata-comics](../../tools/import-wikidata-comics.cjs) أُعيدت كتابته (`--fetch` ثم `--input`). يجمع من Wikidata سلاسل الكوميكس والروايات المصورة والشرائط والويب كوميكس (حد أدنى لروابط ويكيبيديا للأصناف العامة)، ويستبعد المانجا والمانهوا والمانها (اليابان وكوريا والصين وتايوان؛ المرحلة 3) والإيروتيكي. العنوان الإنجليزي وإلا الفرنسي/الألماني/الإيطالي/الإسباني/الهولندي/البرتغالي. ملأ 1,978 من الـ2,000 سجل القديمة في مكانها (الأجزاء 164–170: مبدعون، سنة، ناشر في `pl` و`tags`، تصنيفات نظيفة، `ar` لم يعد نسخة من الإنجليزي)، وأضاف 5,205 (الأجزاء 186–203). الأغلفة: Open Library عبر P648 وإلا ملف Commons (P18) مع استبعاد صور المبدعين وصور الفعاليات والتماثيل والجداريات وأي ملف بسنة ≥1990 (فن الكوميكس الحديث لا يكون على Commons)؛ 389 بغلاف ومؤهلة للاستكشاف. أضيفت ترجمات التصنيفات Superhero وComics وGraphic Novel وComic Strip وWebcomic وWestern وWar وHumor إلى GENRE_AR في [lorefy-app](../../uploads/files/lorefy-app.js). الثبيت 20261203-comics-library-v1. اختبار: [comics-coverage](../../tests/comics-coverage.test.js). باقٍ من المرحلة 2: مجلدات Open Library المجمّعة تحت سلاسلها، صفحة سلسلة وترتيب قراءة، تصفح حسب الناشر، Internet Archive للعصر الذهبي، وقرار GCD.

- 2026-12-03 المرحلة 2 دفعة 2 (مجلدات الكوميكس): [import-openlibrary-comic-volumes](../../tools/import-openlibrary-comic-volumes.cjs) (`--fetch <dir> --wikidata <snapshot>` ثم `--input`) يبحث في Open Library عن كل سلسلة Wikidata لها ≥3 روابط ويكيبيديا ومبدع، بالعنوان وكل المبدعين (OR). `volumeOf` يستخرج رقم المجلد من "Vol./Volume/Tome/Book/t." بعد اسم السلسلة (رقم أو كلمة حتى twenty)، ويرفض الأعداد (#، nº) والمجموعات (omnibus، intégrale، compendium، box set). مجلد واحد لكل رقم: الغلاف أولًا، ثم أسلوب الترقيم الغالب (tome أو vol)، ثم عدد الطبعات؛ "Book" تُسقط إذا كان للسلسلة Vol. المفتاح الدقيق `normalizeText` لا `canonicalWorkKey` (الأخير يحذف أرقام المجلدات فيدمجها). النتيجة 171 سلسلة و1,318 مجلدًا، منها 1,254 سجلًا جديدًا بـ`catalogLevel:'volume'` و`vol` (الأجزاء 204–208)، وملف [lorefy-comic-series.js](../../uploads/lorefy-comic-series.js). قسم «ذات صلة» في [book-series](../../modules/lorefy-book-series.js) يحمّل ملف الكوميكس للكوميكس: «المجلد N»، «هذا المجلد»، «التالي»، وصفحة السلسلة نفسها (wd-Q) تعرض «ابدأ من هنا · المجلد 1» بلا مجلد حالي (يُتجاوز تطابق العنوان لأن "X" يطابق "X, Vol. 1"). البناء يخبز `comicSeriesFirst` ورف «سلاسل كوميكس تبدأها من المجلد الأول» (48، حسب طول السلسلة). تحقق المتصفح: الموتى السائرون المجلد 5 وصفحة السلسلة والرف. حدود: بعض السلاسل تخلط طبعات فرنسية وإنجليزية حين ينقص الإنجليزي رقمًا أو غلافًا (Saga 1 و4). الثبيت 20261203-comic-volumes-v1. باقٍ: تصفح حسب الناشر، Internet Archive للعصر الذهبي، قرار GCD.

- 2026-12-03 المرحلة 2 دفعة 3 (تصفح حسب الناشر): [build-runtime-catalog](../../tools/build-runtime-catalog.js) يطابق `pl` لسجلات الكوميكس المؤهلة ذات الغلاف مع جدول `COMIC_PUBLISHERS` (الطبعات الفرعية تنضم لناشرها: Vertigo وWildStorm → DC، Icon وEpic → Marvel، Top Cow وSkybound → Image)، ويستبعد المجلدات بعد الأول، ويكتب [lorefy-comic-publishers.json](../../uploads/lorefy-comic-publishers.json) (`[key, name, cover, ids]`، ناشر بستة أعمال على الأقل، فواتح السلاسل أولًا، حتى 120). تبويب «الأنواع» في [explore-studio](../../modules/lorefy-explore-studio.js) يعرض «ناشرو الكوميكس» تحت أنواع الأعمال؛ البطاقة تفتح نافذة الرف وتحمّل الأعمال بالمعرّف عبر `loadWorks` لأنها موزعة على أجزاء كثيرة. 11 ناشرًا: Marvel وDC وImage وDark Horse وBOOM! وArchie وDupuis وDargaud وCasterman وDelcourt وSergio Bonelli (6–27 عملًا). لرفع العدد أعطى [import-openlibrary-comic-volumes](../../tools/import-openlibrary-comic-volumes.cjs) 142 سجل سلسلة بلا غلاف غلافَ مجلدها الأول (يُكتب في أجزاء Wikidata عبر `readPart/writePart` المصدّرين من [import-wikidata-comics](../../tools/import-wikidata-comics.cjs)). رُفض حقل publisher في بحث Open Library: يجمع طبعات كل اللغات فيضع Stardust تحت DC وMoby Dick تحت Image. لا ناشرين عرب للكوميكس في البيانات بعد؛ و«قصر الشوق» و«السكرية» مصنفتان كوميكس خطأً (تُراجع مع المرحلة 3). الثبيت 20261203-comic-publishers-v1. اختبار في [book-series](../../tests/book-series.test.js).

- 2026-12-03 المرحلة 3 دفعة 1 (تصحيح الأنواع): [fix-comic-types](../../tools/fix-comic-types.cjs) (`--fetch <dir>` يبحث في MangaUpdates API، ثم `--input <snapshot>`) يصحح سجلات «كوميكس» التي هي مانجا/مانهوا/مانها في الأجزاء الخام مكانها (بايت ببايت خارج السجل المتغير). الشروط: عنوان مطابق تمامًا في MangaUpdates، نوع واحد غير مبهم (رواية خفيفة بنفس العنوان تُلغي المطابقة)، المؤلف اللاتيني ضمن مؤلفي MangaUpdates، والسجل ليس أقدم من السلسلة (روايات كلاسيكية مقتبسة كجيكل وهايد). النتيجة 412: مانجا 386، مانهوا 20، مانها 4، ورواية 2 (ثلاثية محفوظ، مراجعة يدوية). السجل في [comic-type-fixes](../../uploads/catalog-sources/comic-type-fixes.json). [build-runtime-catalog](../../tools/build-runtime-catalog.js) يحسب أهلية الاستكشاف/التوصية للسجلات المصححة بنوعها الأصلي، لأن السياسة لا تقبل عناوين الموضوعات المكتبية للمانجا (Crying Freeman وDearS المكتبية تبقى مخفية)؛ لا تغيّر أي أهلية. 51 سجلًا آخر استبدل غلاف MyAnimeList بغلاف Open Library عبر الدمج (safeCovers). إعادة تشغيل مستورد Open Library/Wikidata تعيد النوع القديم؛ أعد تشغيل `--input` بعده. الثبيت 20261203-comic-types-v1. اختبارات: [comic-types](../../tests/comic-types.test.js)، [comics-coverage](../../tests/comics-coverage.test.js). باقٍ: كوميكس غربية مخزنة كمانجا (Usagi Yojimbo، No pasarán)، إثراء Kitsu/MangaUpdates، أغلفة MAL/FreeWebNovel، 266 عنوانًا بالحروف الآسيوية فقط.

- 2026-12-03 المرحلة 3 دفعة 2 (كوميكس غربية مخزنة كمانجا): مانجا مكتبات Open Library/Wikidata كان نوعها من عنوان موضوع «manga» لا من البلد. [fix-comic-types](../../tools/fix-comic-types.cjs) صار يفحصها أيضًا، ويحوّل أنواع MangaUpdates غير الآسيوية (OEL وFrench وSpanish…) إلى «كوميكس»، ويقبل قائمة مراجعة يدوية `REVIEWED` حين يتعذر الحكم (ترجمة مختلفة لأسماء المبدعين الكوريين، أو غياب العمل عن MangaUpdates). السجل [comic-type-fixes](../../uploads/catalog-sources/comic-type-fixes.json) تراكمي ويحفظ النوع الأصلي (430). الجديد 18: 7 إلى كوميكس (Usagi Yojimbo، Wapsi Square، Manga Shakespeare، No pasarán، Britten and Brülightly، Afterlife)، 7 مانجا إلى مانهوا (Archlord، Moon boy…)، 4 إلى مانجا (Dragon Ball Z، Othello لإيكيزاوا). كل سجل مؤكد يحمل `typeSource`، و[comics-taxonomy](../../modules/lorefy-comics-taxonomy.js) لا يعيد تصنيفه وقت التشغيل من عناوين الموضوعات (كانت تعيد Usagi Yojimbo مانجا وNo pasarán كتابًا مرجعيًا). [build-runtime-catalog](../../tools/build-runtime-catalog.js) يحسب الأهلية بالنوع الأصلي فقط للكوميكس التي صارت مانجا؛ الكوميكس الغربية السبعة صارت ظاهرة بقاعدة الكوميكس العادية. الثبيت 20261203-comic-types-v2. ثغرة قائمة: ios-web/ وios/App/App/public/ في .gitignore والملفات تُتتبع فرديًا بـ`add -f`؛ 88 ملفًا لكل مرآة (منها lorefy-book-series.js والأجزاء 171–207) موجودة على القرص وغير متتبعة، وسكربت المزامنة يتخطاها.

- 2026-12-03 المرحلة 3 دفعة 3 (العناوين بالحروف الآسيوية فقط): 212 طبعة من Open Library/Wikidata عنوانها ياباني/كوري/صيني فقط («フルーツバスケット 23») فلا يجدها بحث لاتيني. [link-native-titles](../../tools/link-native-titles.cjs) (`--fetch` يبحث في AniList GraphQL، ثم `--input`) يطابق العنوان الأصلي تمامًا (بعد حذف «愛蔵版» ورقم المجلد، و«−» بدل «ー»، و½ = 1/2) مع سلسلة واحدة بصيغة MANGA/ONE_SHOT ومبدع ضمن طاقمها (اسم لاتيني أو أصلي)، ويستبعد الروايات الخفيفة. يضيف العنوان الإنجليزي والروماجي مع رقم المجلد إلى `altTitles` (يقرؤها فهرس البحث)، ويصحح النوع من بلد المنشأ مع `typeSource: AniList` (33 كوميكس صارت مانجا، منها Evangelion وJujutsu Kaisen وYotsuba&!). النتيجة 145 من 212؛ الباقي بلا مطابقة مؤكدة. السجل [native-title-links](../../uploads/catalog-sources/native-title-links.json)، وتغييرات النوع تُضاف إلى سجل [comic-type-fixes](../../uploads/catalog-sources/comic-type-fixes.json) عبر `logFixes` المشترك (463). لا تغيير في الأهلية. الرقم الملتصق بالعنوان ليس مجلدًا («ゴルゴ13»). الثبيت 20261203-native-titles-v1. اختبار: [native-titles](../../tests/native-titles.test.js).

- 2026-12-03 المرحلة 3 دفعة 4 (أغلفة MyAnimeList): بعد استبدال المرحلة 0 بالدمج بقي 2,798 سجلًا في ملفات التشغيل بغلاف MAL (سجلات لم تُدمج مع سجل بغلاف آمن). [replace-mal-covers](../../tools/replace-mal-covers.cjs) (`--fetch` يسأل AniList GraphQL بدفعات 50 معرّفًا عبر idMal_in/id_in، ثم `--input`) يستبدل في الأجزاء الخام كل حقل غلاف MAL (sourceCoverUrl/cover/coverImage) بغلاف AniList للعمل نفسه (s4.anilist.co مسموح في cover-api). يتخطى صورة AniList الافتراضية (default.jpg) ومعرّف MAL المشترك بين مدخلين. استُبدل 4,578 سجلًا خامًا؛ بقي 63 غلاف MAL في التشغيل (عمل غير موجود في AniList). لا تغيير في الأهلية أو النوع. السجل [mal-cover-replacements](../../uploads/catalog-sources/mal-cover-replacements.json). ملاحظة حقوق: أغلفة AniList صور ناشرين مستضافة لدى AniList، مثل MangaDex؛ هذا ما تقبله سياسة المرحلة 0، لا ترخيص. الثبيت 20261203-mal-covers-v1. اختبار: [mal-covers](../../tests/mal-covers.test.js). أغلفة FreeWebNovel حُذفت في المرحلة 0 ولا بديل حر لها (1,474 ويب نوفل بلا غلاف).

- 2026-12-03 المرحلة 3 دفعة 5 (بيانات AniList الوصفية): [enrich-anilist-metadata](../../tools/enrich-anilist-metadata.cjs) (`--fetch <dir>` ثم `--input <snapshot>`) يملأ الحقول الفارغة فقط لسجلات mal-/anilist-/api-anilist- من AniList بالمعرّف: الحالة (FINISHED→مكتملة، RELEASING→مستمرة، HIATUS/CANCELLED→متوقفة، NOT_YET_RELEASED→قادمة؛ «مستوردة» تُعد مجهولة)، ch، vol، وaltTitles (إنجليزي، روماجي، أصلي، حتى 4 مرادفات، بلا تكرار العنوان). 6,909 من 6,993 سجلًا. في التشغيل: mal بلا حالة 3,954→64، بلا عناوين بديلة 4,119→102؛ anilist بلا حالة 0 وبلا عناوين 2,340→6. لا تغيير في النوع أو العنوان أو الغلاف أو الأهلية. معرّف MAL مشترك بين عدة مداخل AniList يُعد غامضًا، وAniList قد يعيد null في القائمة (أُصلح في [replace-mal-covers](../../tools/replace-mal-covers.cjs) أيضًا). السجل: `uploads/catalog-sources/anilist-metadata.json`. الدبوس `20261203-anilist-meta-v1`.

- 2026-12-03 المرحلة 4 (خط استيراد ثابت): `npm run catalog:refresh -- <dir> [--only step,step]` ([catalog-refresh](../../tools/catalog-refresh.cjs)) يشغّل الأدوات الثماني بترتيب ثابت (wikidata-series، openlibrary-popular، wikidata-comics، openlibrary-comic-volumes، fix-comic-types، link-native-titles، replace-mal-covers، enrich-anilist-metadata)، كل خطوة `--fetch` إلى `<dir>/<step>/snapshot.json` ثم `--input`، لأن مرشحي كل خطوة من الكتالوج الذي تركته السابقة؛ ثم build-runtime-catalog وفهرس البحث والإثراء العربي، تحت [catalog-import-lock](../../tools/catalog-import-lock.js). قابل للاستئناف: اللقطة المحفوظة لا تُجلب ثانية، والخطوات المنتهية في `<dir>/done.json`. لا يرفع رقم الإصدار ولا يزامن نسخ iOS؛ ذلك يدوي بعده. سجلات المصادر صارت تراكمية (`previousLog` في [fix-comic-types](../../tools/fix-comic-types.cjs)): الأجزاء والأعداد تُجمع، وسجلات AniList تُدمج بالمعرّف (`mergeRecords`)؛ قبلها كانت إعادة التشغيل تمسح توثيق الدفعات السابقة. [catalog-integrity.test](../../tests/catalog-integrity.test.js) يفحص الكتالوج كله بعد طبقة الجودة: لا معرّف مكرر، لا عدادات مختلقة، لا تقييم بلا مصدر، حالة من القيم المعروفة، لا غلاف FreeWebNovel/جرير ولا غلاف خطر على عمل مقترح، وكل سجل مصدر يذكر مصدره وترخيصه أو رابطه. تحديثات delta وقت التشغيل ([catalog-updater](../../modules/lorefy-catalog-updater.js)) تحتاج استضافة بعيدة ونشرًا بإذن، فلم تُفعّل؛ الأجزاء تُحمّل عند الطلب أصلًا.

- 2026-12-03 (بعد المرحلة 4): مصدر بوابة [lorefy-public](../../supabase/functions/lorefy-public/index.ts) لم يعد يسمح بصور ak-asset.jarir.com وfreewebnovel.com (اختبار في cover-source-lock، وحُذف شرط v13 القديم الذي يطلبهما). (نُشر لاحقًا في اليوم نفسه، انظر البند التالي.) `.gitattributes` يثبت `**/lorefy-chapter-runtime.js` على LF لأن اختبار chapter-runtime يقارنه بايتًا ببايت مع مخرجات المولّد؛ على Windows مع core.autocrlf كان يفشل.
- 2026-12-03 (نشر البوابة): بموافقة المالك نُشرت [lorefy-public](../../supabase/functions/lorefy-public/index.ts) على الإنتاج qsroxmltioxqozmykens من محرر Supabase في المتصفح (موصل Supabase يرى حسابًا آخر، ودخول CLI فشل بخطأ Transport). النسخة المنشورة قبلها كانت مصدر 91c71ec (Jikan إلى api.tenrai.org كان منشورًا أصلًا) ولم يكن فيها a2e802a ولا a69af97. بعد النشر النص المنشور يطابق المصدر المحلي (sha256 eb2477fa6ab0). فحص حي: catalog-mangadex 200 مع Access-Control-Expose-Headers، catalog-jikan 200، AniList POST 200، وسائط s4.anilist.co 200 image/jpeg، jarir وfreewebnovel 400 «Invalid image source»، مزود مجهول 404 مع no-store، الصفحات الخمس 200. لم يُختبر: رد 413 للحجم الكبير ولا تمرير Retry-After من مزود فعلي.

- 2026-12-03 (GCD، مؤجل، حلّ محله البند التالي): دخول الحساب فشل («username and password didn't match»، غالبًا البريد غير مؤكد). واجهة GCD العامة `https://www.comics.org/api/` تعمل بلا دخول: `series/name/<title>/` و`series/name/<title>/year/<yr>/` (50 نتيجة للصفحة، 234,749 سلسلة)، بلا أسماء مبدعين في نتائج السلسلة. عينة 15 سلسلة wd-Q: 3 تطابقات، اثنتان منها طبعات أسترالية معادة (ناشر خطأ). [enrich-gcd-series](../../tools/enrich-gcd-series.cjs) مسودة غير مدمجة في catalog-refresh ولا مختبرة؛ لا تُطبَّق قبل إضافة تحقق من المبدع عبر بيانات عدد من السلسلة (story_set). الأغلفة محفوظة الحقوق ولا تُستخدم؛ البيانات CC BY-SA 4.0.
- 2026-12-03 (GCD، مطبّق): [enrich-gcd-series](../../tools/enrich-gcd-series.cjs) يقرأ نسخة GCD SQLite المحمّلة من https://www.comics.org/download/ (2026-12-01.db، 7 جيجا، خارج المستودع) بـ`--fetch <dir> --db <file>` ثم `--input`. سجلات wd-Q «كوميكس» الناقصة سنة/ناشرًا/حالة تُطابق بعنوان مطابق، ولا تُقبل السلسلة إلا إذا ذكرت اعتمادات أول 40 عددًا أحد مبدعي السجل (أسماء كاملة، 4 أحرف فأكثر) أو كان ناشرها ناشر السجل. تُؤخذ أقدم طبعة متحققة (Buddy Longway: Le Lombard 1974 لا الطبعات المترجمة)؛ يُتخطى السجل إذا تساوى ناشران في أقدم سنة، أو إذا وُجدت سلسلة أقدم بالعنوان نفسه لم نتحقق منها (الأصل محتمل: Maze Agency/Comico، Cosa Nostra)، أو إذا ابتعدت أقدم طبعة أكثر من 3 سنوات عن سنة السجل. «مكتملة» فقط إذا انتهت كل الطبعات ولا طبعة جارية؛ «غير معروفة» في الأجزاء الخام تُعامل كحالة فارغة (KNOWN من enrich-anilist-metadata). النتيجة: 1,313 سجلًا (897 سنة، 664 ناشرًا، 1,130 حالة)، بلا فقد (134,580 معرّفًا)، السجل في [gcd-series.json](../../uploads/catalog-sources/gcd-series.json)، والدبوس 20261203-catalog-gcd-v1، والمرايا متزامنة، وnpm test 3704/3704. عينة 30 يدوية: الأغلب صحيح؛ الخطأ الباقي المعروف قصص الجرائد (Sad Sack، Priscilla's Pop): GCD يسجل الكتب المجمعة فتأتي السنة سنة أول كتاب والحالة من الطبعات. أداء: استعلام مدمج على 12 مليون اعتماد كان يستغرق 30 ثانية للسلسلة؛ بحث مفهرس لكل صف مع `+deleted` (يبعد SQLite عن فهرس deleted) جعل التشغيل كله 47 ثانية. غير مدمجة في catalog-refresh لأنها تحتاج ملف النسخة. البيانات CC BY-SA 4.0 تتطلب نسبة GCD ورابطًا عند العرض العام؛ الأغلفة لا تُستخدم.
- 2026-12-04: [[sessions/2026-12-04-Author-Pages]] — searching an author name shows author rows above the results, opening a full author page (works from `authorWorks`, facts from Wikipedia and Wikidata through the public gateway).
