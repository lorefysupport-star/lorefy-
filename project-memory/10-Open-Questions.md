---
kind: verification-backlog
status: requires-revalidation
date: 2026-10-14
aliases: ["المشكلات", "النواقص", "المتبقي", "blockers"]
---
# أمور لا تُغلق بالافتراض

20 December 2026 · [[sessions/2026-12-20-iOS-Help]] · Store-signed build 41 inspected. Device validation and App Review remain pending.

20 December 2026 · [[sessions/2026-12-20-iOS-Diagnostics]] · Unsigned simulator checks cover launch and login controls. Signed-device and store evidence remain separate.

20 December 2026 · [[sessions/2026-12-20-Apple-Mumbai]] · Mumbai signup hook verified. Apple function configuration restored. Verify fresh Apple authorization and revocation on a disposable signed-device account before marking deletion ready.

17 December 2026 · [[sessions/2026-12-17-Mobile-Handoff]] · iOS 41 production-mode source on main. The strict Apple gate still reports 11 open checks, including revocation, content permissions, live policies and device evidence.

15 December 2026 · [[sessions/2026-12-15-Apple-Store-41]] · Still open: catalog permissions, live policy, privacy and ad configuration, review credentials, signed-device and moderation evidence, and store fields.

14 December 2026 · [[sessions/2026-12-14-Apple-Beta-40]] · Verify the same-account upgrade and pending edits on Mumbai before switching accounts. Test Google and native Apple on signed Build 40. Review SDK linkage against the 13 published types, document media rights and measure the distributed download. Apple browser OAuth remains separate from the native flow.

14 December 2026 · [[sessions/2026-12-14-Reader-Onboarding]] · Check provider returns, keyboard insets and VoiceOver on iPhone with a signed native build. Local onboarding checks use demo accounts.

14 December 2026 · [[sessions/2026-12-14-Feather-Ratings]] · Check feather legibility on physical iOS and Android screens and exported images after social compression.

14 December 2026 · [[sessions/2026-12-14-Motion]] · Verify interrupted touch, snap restoration, long lists and Reduce Motion in native iOS and Android WebViews. Browser checks cannot measure device refresh, thermal load or haptics.

14 December 2026 · [[sessions/2026-12-14-Pixel-Feather]] · Check the native home-screen icon, system launch and the transition to the first web frame on iOS and Android.

14 December 2026 · [[12-Device-Repairs]] · Verify retry after a network interruption at startup, direct inbox entry from a profile, and marking a paginated inbox read during refresh on a physical device. The source tests do not exercise provider sign-in or push delivery on a phone.

14 December 2026 · [[sessions/2026-12-14-Share-Plus]] · Real-account poster delivery and physical iOS and Android image presentation remain open. The new browser flow validated local demo data only.

14 December 2026 · [[sessions/2026-12-14-Share-Polish]] · Still open after browser file checks — verify a long review, a private recap and a ranking in the physical iOS and Android share sheets.

[[sessions/2026-12-14-Interface-Audit]] verifies the browser paths with demo accounts. Confirm safe areas, VoiceOver, the real keyboard, native sharing, sign-in redirects and delivery of notifications on a device. External artwork can still fail upstream. The local retry tests cover recovery after reconnection.

[[sessions/2026-12-11-Codex-UI-UX-Round-2]] leaves Android and screen-reader validation, native sharing,
provider data and remaining low-severity labels open after local verification.

[[sessions/2026-11-05-Crafted-Frames-Integration]] verifies eight new frames in
source, local browser and the installed SQL definition. It does not certify
physical-iPhone frame time, live two-account UI, or delivery to older installed
clients. A native release remains separately authorized; no build was created.

[[sessions/2026-11-01-Home-Reaction-Feedback]] and
[[sessions/2026-11-01-Home-Reading-Hierarchy]] cover local Home action feedback,
reading geometry and displayed progress units.3137 full tests plus192/288 browser
checks are not physical-device latency, production reaction/Realtime acceptance,
remote artwork coverage or an installed update. Preserve those boundaries.

[[sessions/2026-10-30-Kitsu-Complete-Pagination]] closes the local six-page
truncation/retry defect with3057 full tests/192 UI fixture checks. Live provider,
catalog title-match coverage, native network access, durable jobs and public
review retrieval remain open. CSV acceptance rerun180 with actual theme checks.

[[sessions/2026-10-30-Import-Written-Reviews]] closes explicit CSV review loss
locally, not public provider review retrieval, live cloud acknowledgment, native
file access or resumable background jobs. Existing authored text stays protected.
Kitsu pagination has its own later acceptance note; do not describe the whole
import service as done or apply that evidence to other providers.

[[sessions/2026-10-30-Inbox-Reconnect]] closes reproducible source reconnect,
parallel refresh and read-state regressions, not real two-device service delivery
or a new installed version. Source push is authorized; server data/billing and
native distribution remain unchanged. Broader Pro adoption stages stay open.

[[sessions/2026-10-30-Supabase-Pro-Adoption]] confirms Pro and available backups
without restoring production. Private signing cache is local, not a live CDN
benchmark. Responsive transformations, Storage-byte backup destination, isolated
restore drill, realtime reconnect/two-account acceptance and Apple503 diagnosis
remain open. No automatic resource purchases, SQL replay or secret changes.

[[sessions/2026-10-29-Cover-Edition-Choice]] closes local F13 preview/apply,
identity and persistence acceptance, not live metadata completeness or physical
photo/cloud permissions.2973 source tests and108 local browser checks. Owner
authorized a GitHub source checkpoint only; no new build or service mutation.
Next source acceptance is F15 inbox, then F16 entry/preferences.

[[sessions/2026-10-29-Library-Shelf-Acceptance]] closes bounded local F12 count,
geometry and native work-opening acceptance, not full Library flows or every
touch target. Reader caption competition and spine text pointer interception
were reproduced and fixed; original wood/data retained. Next F13 cover/source
choice. Native iPhone, physical text scaling and live artwork remain unverified.

[[sessions/2026-10-29-Search-Edition-Groups]] delivers the bounded local F08
journey. It does not repair unknown cached metadata or certify every provider
record as a distinct physical edition. Original IDs and reading state retained;
real gateway/provider/iPhone acceptance stays open. Next source task is F12
Library count acceptance. F07 remains one deferred task, not the default queue.

Execution ordering now follows [[19-UI-Execution-Control]], not the "next" text
in old session notes. Remaining F07 owners form one deferred item. F08 was
subsequently delivered locally; preserve sameWork explicit-ID safeguards and
stored reading state. The reset itself was documentation/source review; its
later implementation has its own evidence and does not certify device/services.

[[sessions/2026-10-29-UI-Foundation-Phase-Twenty-Two]] verifies only owner rated
strip/gallery images:2950 source tests,86 local browser cases,24 unchanged
dimensions. Native work opening is spied and inert/resume is controlled; no real
account saved. Favorite/public portraits, picker choices, other F07 owners,
F08, two-account services and physical-device acceptance remain open.

[[sessions/2026-10-29-UI-Foundation-Phase-Twenty-One]] verifies modern Lists
envelopes/detail/editor/candidates, not all public/profile media.126 controlled
browser cases include timeout, repeated pending Retry and account replacement;
42 unchanged dimensions. Source2940 tests. Other F07 media, F08 and native/live
service acceptance remain. No real account list was saved or service changed.

[[sessions/2026-10-29-UI-Foundation-Phase-Twenty]] verifies category-board media
and picker result guards locally, not public/profile media or production saves.
131 fixture cases include close/replacement/owner file-read boundaries with a
mocked writer. Active writes/transport are not cancelled; backend ownership,
two-account services, iPhone acceptance, remaining F07 owners and F08 stay open.

[[sessions/2026-10-29-UI-Foundation-Phase-Nineteen]] verifies legacy top-ten
character list/podium/cast faces, not category boards or all profile lists.
Native Remove/Edit/Retry no longer nest; late cast cannot repaint an obsolete
view.117 local browser cases and30 unchanged circle sizes do not certify native
accessibility, services or account sync. Other F07 image owners and F08 remain.

[[sessions/2026-10-29-UI-Foundation-Phase-Eighteen]] verifies rating-page portraits
and current picker preview, not all character UI. Boards, public/rated/list faces,
picker choices and character-page work cover remain separate owners; profile
media and published attachments remain too.119 browser cases/6 dimension
configurations are local fixtures, not live-provider/device acceptance. F08 open.

[[sessions/2026-10-29-UI-Foundation-Phase-Seventeen]] verifies Work hero, Review
Editor mini cover and draft pictures locally.107 controlled browser cases and
6 geometry configurations are not provider/device acceptance. Profile/character
art, published uploads/quotes and picker owners remain, as does F08. A bounded
image deadline is not cancellation of a still-pending native image request.

[[sessions/2026-10-29-UI-Foundation-Phase-Sixteen]] verifies Explore featured/
format art and friend/review work covers locally.54 browser cases and12 dimension
comparisons do not certify all review locations, providers or hardware. Work
hero, profile/character media, uploaded/quote images and picker internals remain
separate owners. F08 edition grouping is still open; no production change.

[[sessions/2026-10-29-UI-Foundation-Phase-Fifteen]] verifies Home Continue
reading poster/background/selection thumbnails locally. Failed thumbnails remain
selectable; they do not auto-retry after a separate poster succeeds. Home review
and feed covers, other hero/format art, avatar/character images and pickers remain
separate.40 controlled browser cases are not real-provider or device evidence.

[[sessions/2026-10-29-UI-Foundation-Phase-Fourteen]] verifies managed work covers
in Library, owner layouts and visitor library/favorites locally.53 interaction
cases and26 geometry comparisons do not close all F07: Home, feature art, format
tiles, avatars/character media, picker internals and physical/provider evidence
remain separate. Existing Reader spine styling was preserved, not redesigned.

[[sessions/2026-10-29-UI-Foundation-Phase-Thirteen]] verifies the first managed
cover consumers, not all F07. Adopt deliberately in Library/Profile/Home while
preserving their cover/Showcase/shelf geometry. Legacy/public-profile paths,
feature art, format tiles, provider/CORS availability and native validation stay
separate. Controlled image fixtures do not prove a provider outage was repaired.

[[sessions/2026-10-28-UI-Foundation-Phase-Twelve]] supplies local evidence for
the work/search creator portion left open in Phase Eleven. Author bibliography,
other secondary text, physical text scaling and service verification stay open.
F07 cover loading/failure/retry and F08 edition grouping remain next; the fixture
screenshots do not certify image-provider availability.

[[sessions/2026-10-28-UI-Foundation-Phase-Eleven]] verifies post/reply action copy,
plural counters and cached-card updates locally. Review counters, other copy,
long work-author names, language switching in every already-open dialog and
native/real-account service acceptance remain open; no notification changes.

[[sessions/2026-10-28-UI-Foundation-Phase-Ten]] verifies reading-title bidi,
clamping and caption growth locally, including2x inline font fixtures. This is
not native Dynamic Type, browser zoom or VoiceOver evidence. Remaining long
authors/other text surfaces, community/counter grammar, live two-account visits
and external artwork availability still need separate checks.

[[sessions/2026-10-28-UI-Foundation-Phase-Nine]] verifies reading labels and
named profile cover actions locally. Full counter grammar, remaining copy,
live imports, real two-account visits and iPhone/VoiceOver are still open.

[[sessions/2026-10-28-UI-Foundation-Phase-Eight]] verifies local legal/support
presentation only. Original Arabic policies/dates are preserved, not newly
approved. Translations, public-document deployment, actual offline install and
iPhone/VoiceOver/Dynamic Type remain unverified.

Review-report UI/source verified in
[[sessions/2026-10-28-UI-Foundation-Phase-Seven]]. Live moderation delivery,
retry idempotency, physical iPhone/VoiceOver and broader post-reporting coverage
were not exercised. Do not close these gates from the local fixture tests.

[[sessions/2026-10-20-Publisher-Index]] يكمل58خانة نبذةناشر،ويضيف29نبذة
دونتغييرالمحفوظ. بقي1190نقصنبذةو1206سجلاتذاتنواقصحقولمتداخلة فيالمكتبة
العربية؛92بلامرجعمصدر،1111غيرمفحوصة،2حجب و1مهلة مرصودةسابقًا فقط.
النبذمؤكدةفيالمصدر والمتصفح،ولا إغلاقللجهاز أوكلالمزوّدين الحيين.

[[sessions/2026-10-20-Remaining-Skills]] يثبت إصلاح بقاء خطأ بحث الشخصيات
عند تبديل الوضع في المصدر والمتصفح؛ لا إغلاق للجهاز أوVoiceOver.
أُغلق غياب التحكم الواضح لاحقًا في[[sessions/2026-10-20-Carousel-Publisher]]؛
زرإيقاف/تشغيل مثبت فيالمصدر وست حالاتمتصفح،دونادعاءVoiceOver أوجهاز.
أُثريت3نبذ منصفحاتالناشر؛بقيةالكتالوج يحتاجمصدرًا مسموحًا وهويةموثقة؛الحجبلايثبتغيابالبيانات،
وحالةاستيرادفيمنتجآخرلا تثبتخللًامحليًا.

[[sessions/2026-10-20-Skills-Application]] موثق على المصدر المحلي والمتصفح؛
رفع GitHub وتحديث النسخة المثبتة واختبارات VoiceOver والجهاز والخدمة
لم تحدث ضمن الجولة، ولا تُستنتج من2324 اختبارًا ناجحًا.

[[15-Work-Control]] تعرض المتابعة المنظمة للمعرض والإطارات وتسليم APNs.
هي طبقة عمل مرتبطة بهذا السجل، لا دليل إغلاق أو بديلًا عن الأدلة التاريخية.

سجل الجلب بعد `64e4e63` وإصلاح LF-009 في
[[sessions/2026-10-15-Source-Reorganization]]. [[14-Feature-Coverage]] يحدد
ما تغطيه الاختبارات وما لا تغطيه. لا بناء جديد بطلب المالك؛ يُطوّر المصدر فقط.

عدّاد الشخصيات يعتمد التقييم المحفوظ، وأُصلح تحديث المعرض المفتوح وإعادة
المحاولة لاحقًا في [[sessions/2026-10-15-Gallery-Hydration-Repair]] بعد 9
اختبارات regression ومعاينة معزولة. هذا إغلاق لنطاق المصدر؛ لا يثبت تحديث
النسخة المثبتة أو توافر كل مصدر شخصيات خارجي.

لاحقًا أُصلح محرر الشخصيات نفسه: ملكية الحساب في
[[sessions/2026-10-15-Character-Editor-Owner]]، التحميل والمحاولة في
[[sessions/2026-10-15-Character-Editor-Hydration]]، واللغة وقص الإجراءات في
[[sessions/2026-10-16-Character-Editor-Locale]]. اختبار push واحد والاستقبال
والفتح مؤكدة في [[sessions/2026-10-16-Authorized-Push-Check]]؛ لا تعميم لكل
الأجهزة، ولم يُنشر إصلاح النقل المحلي.

[[sessions/2026-10-15-Live-Reading-Spoilers]] أثبت وأصلح في المصدر والمتصفح
كشف الحرق من legacy، تحديث عداد الفصل، وفقد المسودة الناتج من خلط إجمالي العمل
بتقدم المستخدم. لا يثبت البث الحي تركيب المصدر الجديد أو نجاح المزامنة الحقيقية.

[[sessions/2026-10-15-Reading-Ownership]] أغلق في المصدر والمتصفح إعادة استخدام
`ch` القديم بدل صفر `chapter`، والتراجع غير المملوك للحساب. لا يُغلق ذلك اختبار
force-quit أو المزامنة بين جهازين حقيقيين، ولا يثبت تثبيت المصدر الجديد على الآيفون.

[[sessions/2026-10-15-Privacy-Safety-Repairs]] أغلق في المصدر والمتصفح خلل غياب
القوائم الجديدة من إعدادات الخصوصية والنجاح الكاذب بإلغاء الحظر. تطبيق التعديلات
على جهاز فعلي والتحقق من الحالة السحابية يظلان منفصلين عن الاختبارات المعزولة.

بعد [[sessions/2026-10-15-GitHub-Sync]] تبقى اختبارات الجهاز مطلوبة على حزمة
جديدة من المصدر المدمج. يُعتمد عقد LF-002 للتقدم المحفوظ بدل العرض المشتق
من الحالة في الإصلاح المحلي السابق؛ لا يُعاد تشغيل أي migration بسبب الدمج.

هذه قائمة من أدلة المصدر المؤرخة، وليست فحصًا مباشرًا للحسابات أو الخدمات.
لا تغيّر الأسرار أو قاعدة البيانات ولا تصدر بناءً جديدًا بسبب هذه القائمة.

| الأولوية | ما يحتاج تحققًا | الدليل المؤرخ | شرط الإغلاق |
| --- | --- | --- | --- |
| قبل تعميم الاعتماد على push | كل أحداث وأجهزة APNs | التاريخ القديم في [تقرير 13 أكتوبر](../docs/NOTIFICATIONS_VERIFICATION_2026-10-13.md)، ثم [[sessions/2026-10-16-Authorized-Push-Check]] أثبت اختبارًا واحدًا من trigger إلى الاستقبال والفتح | فحوص الحالات الأخرى والأجهزة/الإذن/الإقلاع البارد لم تثبت؛ إصلاح النقل في المصدر فقط |
| قبل الإصدار العام | حقوق المحتوى ومراجعة الخصوصية | [حقوق المحتوى](../docs/CONTENT_RIGHTS_AUDIT.md)، [فجوات Build 34](../docs/BUILD34_KNOWN_GAPS.md) | أدلة مراجعة واعتماد مالك؛ نجاح UI لا يغلقها |
| قبل الاعتماد على الحفظ | force-quit/offline وحساب ثان | [إصلاح استرجاع الحالة](../docs/STATE_RECOVERY_FIX_2026-10-03.md) | اختبار حسابين مخصصين وأجهزة حقيقية دون بيانات مستخدمين فعليين |
| قبل تعديل اللستات العامة | وضع RPC/migration الفعلي | [تقرير 11 أكتوبر](../docs/FEATURE_AUDIT_20261011.md) | فحص قراءة مصرح به للعقد المنشور، لا إعادة تشغيل migration تلقائيًا |
| قبل ادعاء سلاسة iPhone | scrolling/memory/cold launch | [تحديث 14 أكتوبر](../docs/APP_UPDATE_2026-10-14.md) | قياسات جهاز حقيقي وإجراءات قابلة للتكرار |
| قبل عمل بيع حقيقي | الحالة التجارية الحالية للحزم | [[decisions/Temporary-Free-Bundles]]، [ملف الحزم](../docs/PAID_COLLECTIONS_2026-10-11.md) | إعادة فحص العقد المحلي والخادم حسب طلب المستخدم؛ لا تفعّل تحصيلًا |
| قبل تغيير الاعتماديات | انطباق تحذيرات قديمة على المصدر الحالي | [الفجوات التاريخية](../docs/BUILD34_KNOWN_GAPS.md) و[[04-Current-State]] | فحص جديد للنسخ والمسارات المتأثرة؛ لا تعتمد على نسخة Build 34 القديمة |

عند وجود دليل جديد: حدّث الصف مع التاريخ، الأمر/الخطوات، النتيجة وحدودها،
واربط سجل الجلسة. احتفظ بالدليل القديم بوصفه تاريخيًا، لا تحذفه.

[[00-Home]] | [[06-Known-Risks]] | [[05-Verification]]

## متابعة الدراسة المقارنة
[[sessions/2026-10-16-Friend-Rating-Rows]] و[[sessions/2026-10-16-Diary-Position-Defaults]] تعالجان عيوب المصدر المرصودة. جودة كل كتاب/غلاف وبحث عربي شامل واختبار زائر وتحديث الهاتف ليست مغلقة بهذه الجولة؛ أعطال Lootd لا تُنسب تلقائياً إلى لورفاي.


- [[sessions/2026-10-21-UIUX-Story]]: أُغلق ظهور «المزيد» بلا نص مخفي وغياب رابط المصدر النصي محليًا، مع12حالة متصفح. تبقى مراجعة VoiceOver والتكبير علىiOS الحقيقي منفصلة؛ لا تغيير لحقوق المحتوى أو اكتمال الكتالوج.


- [[sessions/2026-10-21-Story-Source-Hidden-Humanizer]]: عرض رابط مصدر النبذة غير مطلوب بقرار المالك؛ لا يعاد إدخاله بوصف غيابه عيبًا. النبذات نفسها محفوظة؛ تحسين لغة المراجعات فقط. قيود الجهاز والوصول الحي لم تتغير.


- [[sessions/2026-10-21-Impeccable-Reader-Filters]]: أُغلق غياب حالة اختيار مبرمجة لفلاتر القراء في المصدر والمتصفح؛32حالة كيبورد، مع بقاء VoiceOver والجهاز الفعلي منفصلين. لا تغيير لقرار حذف مصدر النبذة أو محتواها.


- [[sessions/2026-10-21-Ponytail-Empty-Facts]]: أُغلق فراغ شريط البيانات عند غيابها في المصدر والمتصفح؛ الشريط المليء ما زال ظاهرًا. لا تغيير لمحتوى النبذات أو دقة بيانات الكتالوج أو حدود الجهاز.


- [[sessions/2026-10-21-Hallmark-Chapter-Hierarchy]]: زحمة عنوان «غير متوفر» أُزيلت من الصفوف الفارغة؛ لا ادعاء بإضافة أسماء أو فصول جديدة. حالات المزود QA فقط؛ تحقق الخدمة والجهاز مستقلان. قرار حفظ النبذات وإخفاء رابط المصدر باقٍ.


- [[sessions/2026-10-21-GitHub-Skills-Handoff]]: أذن المالك بنشر هذه التغييرات على GitHub، فيُستبدل قيد محلي فقط لهذا التسليم. لا يغيّر ذلك حدود الجهاز وVoiceOver أوالخدمات أوإصدارiOS.

2026-10-29: [[sessions/2026-10-29-Jikan-Retirement]] supersedes the temporary Jikan-outage diagnosis with confirmed service retirement and a verified replacement. Native delivery, provider peak-load behavior and search first-result latency remain open; no app-wide speed claim.

2026-10-29: [[sessions/2026-10-29-Search-Performance]] repairs and measures search startup/provider/CPU bottlenecks in source and local browser, superseding the previous unmeasured first-result status. Real-user latency distribution, provider peak-load and physical iPhone acceptance remain open; committing source does not update installed builds.

2026-10-29 service follow-up: [[sessions/2026-10-29-Supabase-Pro-Optimization]] confirms the Pro upgrade and healthy project, with targeted SQL optimization deployed and verified. Jikan upstream/connectivity failures, Apple authorization missing configuration, Google Books rate limits, full authenticated isolation and backup/restore evidence remain open. Historic billing 402 errors are followed by catalog 200 responses; no native release was created.

Same-day integration: the server optimization's initial Jikan failure/inference
is superseded by [[sessions/2026-10-29-Jikan-Retirement]], and its separate search
latency follow-up has source/browser evidence in [[sessions/2026-10-29-Search-Performance]].
Apple server configuration, physical-device acceptance and installed-client
release delivery remain open. Applied SQL history is preserved, not replayed.

2026-10-30: [[sessions/2026-10-30-Search-Audit]] resolves reproduced source/index/API/UI/character inefficiencies and hidden All-format error states. Live primary search probes return valid200; GoogleBooks429quota remains, and optional bibliography providers remain gated. Gateway source still needs separately authorized deployment; installed-native/device, peak-load, unreviewed metadata and20s stalled-shard queue limits remain open.

- [[sessions/2026-12-15-Apple-Store-41|iOS 41]] هل حُدّث رابط آبل من المشروع السابق وطُوبقت حقول الخصوصية مع الأرشيف النهائي؟
- [[sessions/2026-12-15-Apple-Store-41|iOS 41]] هل حُفظ تفويض Apple بعد ضبط إعدادات مومباي واختُبر إبطاله عند حذف حساب تجريبي من جهاز موقّع؟

- [[sessions/2026-12-05-Audit-Privacy-Fixes#2026-12-20 · Discord|Discord 2026-12-20]] · ios — هل نجح رجوع Google المتأخر وحفظ التعديلات من جهازين على نسخة موقّعة؟

- [[sessions/2026-12-05-Audit-Privacy-Fixes#2026-12-20 · Beta reports|Beta reports 2026-12-20]] · ios — هل يتطابق تمرير الرف وحفظ المفضلة والرجوع من تسجيل Google على جهاز حقيقي مع الاختبار المحلي؟ يلزم تحديث أعداد الفصول عند توفر دليل أحدث من الناشر.
