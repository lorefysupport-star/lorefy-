---
kind: dashboard
status: maintained
date: 2026-10-15
aliases: ["لوحة التطوير", "العمل المتبقي", "control center"]
---
# لوحة تطوير Lorefy

[[sessions/2026-12-11-Print-Share-Redesign]] has source and local Chromium
evidence for the share exports. Android emulator review and OS share delivery
are open. Native sync belongs to the reviewer.

[[sessions/2026-11-02-Prebuild-Repairs]]: R-04 dependency advisories repaired,
3361 tests/zero npm advisories. Startup diversification now uses request-local
features,3365 tests and three browser pairs; selection median46.4 to4.5ms under4x.
Do not repeat that repair as new or claim whole-app10x. Apple web setup explicitly
deferred by owner; no credential changes. Privacy/rights, physical-device and
live two-account/advisor acceptance stay open. No native build is authorized.

A-009 in [[sessions/2026-11-02-App-Interactions]] closes the edition-preview
artwork follow-up with3357 full tests,40 browser cases and48 retry regressions.
Do not repeat A-008/A-009 as new work. Next acceptance areas: long-lived import
datasets and offline/reconnect recovery using isolated fixtures; real provider,
cloud acknowledgement, two-account auth and hardware remain separate gates.

A-008 in [[sessions/2026-11-02-App-Interactions]] closes the import selection
retry defect with3353 full tests and48 actual browser checks. Next inspect
edition-preview artwork against the current match; do not count it as fixed
without reproduction. Live provider/cloud/device acceptance remains separate.

A-007 in [[sessions/2026-11-02-App-Interactions]] completes the A-006 reply/edit
owner follow-up:3349 source tests,144 browser cases and148 modal/edit/reply
regressions pass. Do not repeat these as new findings. Remaining gates are real
two-account/server acceptance, long sessions/offline/hardware and native delivery;
the controlled browser auth fixture does not close them. No build or deployment.

A-006 in [[sessions/2026-11-02-App-Interactions]] passes3335 tests,88 deferred
browser cases and104 modal regressions. Composer/picker ownership is repaired;
continue inspecting reply/edit pre-dispatch session changes, then preserve the
explicit hardware/live-service gates. No build, deployment or production write.

[[sessions/2026-11-02-App-Interactions]] is the current application-wide pass.
A-001/A-002 verified3304 tests,18 edit-lifecycle and104 modal browser checks.
A-003 export lifecycle passes3313 tests/44 browser checks; do not redo it as new.
A-004 reply lifetime passes3318 tests/26 browser checks; cross-page168 and fresh
Explore140/Profile120 also pass. A-005 closes inbox copy with3320 tests/100
support-flow cases. The local interaction checkpoint is complete for its defined
cases, not exhaustive app certification. Next gates: real two-account/service,
large/long-session/offline and physical keyboard/Photos/share/push acceptance.
Do not repeat A-001..005; source-only, per-repair push, no writes or build.

[[sessions/2026-11-02-Explore-Interactions]] E-001/E-002 pass3293 source tests
and192 final browser checks. Do not repeat dialog-focus/pagination fixes as new
work. Native keyboard/long-scroll and live provider completeness/latency remain
unverified; preserve source-only/no-deployment boundaries.

[[sessions/2026-11-02-Explore-Interactions]] E-001 passes3286 tests/162 browser
checks. The format pagination follow-up is now repaired in E-002. No redesign,
native build or service mutation.

P-003 in [[sessions/2026-11-02-Profile-Interactions]] closes visitor dialog focus,
Escape and background-isolation gaps:3283 tests/276 new browser checks. Do not
repeat P-001..003 as new work. Next audits should target a different reproduced
contract; native media/keyboard, real accounts and all-pack long-session remain
independent checks. No native build or production deployment.

[[sessions/2026-11-02-Profile-Interactions]] P-001 passes3276 tests and136 demo
browser checks. P-002 closes the clipped Reader prompt with18 additional browser
cases and3278 full tests. Keep source, real-account, every-frame-pack and native
QA distinct; no native build or production deployment.

Chapter metadata duplicate repair in [[sessions/2026-11-01-Image-Delivery]]
passes3267 tests and AR/EN x320/390 browser evidence (4 requests to1). Next
image work must measure actual provider/render behavior; no generic cache or
all-app speed claim from this scoped improvement. Native QA remains open.

[[sessions/2026-11-01-Image-Delivery]] resolves observed local image502s and
empty chapter posters, with3262 tests and real-provider decode evidence. Keep
external provider latency/cold-cache/native acceptance open. No build authorized.

S-003 in [[sessions/2026-11-01-Smooth-Runtime]] fixes preview no-op review
render loops (3250 tests/16 browser checks). S-004 removes unnecessary empty-feed
layout reads;3255 source tests/120 browser cases and mirrors verified for its
separate push. Remaining cold launch/native/real-provider profiling stays open.

Smooth runtime: [[sessions/2026-11-01-Smooth-Runtime]]. S-001 cover computation
passes3240 tests/28 browser checks. S-002 scroll repair passes3246 source tests
and13 actual-app/DOM checks before its own push. Short demo observer probe did
not demonstrate an idle storm; do not claim full/native runtime optimization.
Maintain independent native/network/large-live-feed gates; no build authorized.

Shelf-theme patch: [[sessions/2026-11-01-Profile-Material-Continuity]]. Actual
palette/layout matrix474/474, full source suite3236/3236 and six byte-identical
mirrors verified before the repair push. Native/device acceptance stays separate.

Character studio source work: [[sessions/2026-11-01-Character-Studio]]. Remaining
acceptance: real account image durability and native Photos/camera/keyboard;
no new native build or production deployment is authorized by this source pass.
Final acceptance in this pass:3234 tests/184 local browser checks, zero failures.

Favorite-type repair: [[sessions/2026-11-01-Reading-Favorite-Type]]. Next source
task is owner top/rated-character selection, search and image-edit ergonomics.
Preserve scores/slots/owner guards and verify actual UI, not only source patterns.

Completed-empty repair in [[sessions/2026-11-01-Completed-Empty-Progress]] passes
3225 source tests/48 actual-app demo checks. Next acceptance is the same Read/
rating/restart path on an authorized actual account/device and cloud parity.
Do not invent totals for unknown works or create a native build without request.

C-006..008 passes3219 tests/120 final browser checks in
[[sessions/2026-11-01-Community-Timeline]]: loaded-range/anchor, target reads and
old-read reaction ordering are repaired locally. Next acceptance: actual
two-reader delivery, native long-scroll/FPS and real reconnect/network behavior.
Do not infer those from the controlled180-row fixture or start a native build.

C-007 passes3216 tests/100 browser checks in
[[sessions/2026-11-01-Community-Timeline]]: targeted known-post refresh is complete
locally. Next inspect old in-flight reads versus optimistic reaction changes;
real two-reader/native/network and larger timeline acceptance remain open.

C-006 passes3209 tests/68 local paged/anchor checks in
[[sessions/2026-11-01-Community-Timeline]]. Next: targeted known-post refresh for
reactions, without keeping withdrawn rows or repeating whole-window requests.

Community C-001..005 source pass:3199 tests and final Rails68/68, with earlier
actual demo smoke32/32. [[sessions/2026-11-01-Community-Timeline]] records each
separate repair and push; next acceptance is real two-reader/native/network and
long pagination, not another redesign or a claim that all latency is eliminated.

C-001..004 in [[sessions/2026-11-01-Community-Timeline]] pass3198 tests/194 local
browser checks. Source routing/friend/post/reaction repairs are verified. Open:
real two-reader arrival, native smoothness/network timing, long pagination and
two-RPC partial outcomes. No build or production mutation in this pass.

C-003 passes3190 tests/20 browser checks in [[sessions/2026-11-01-Community-Timeline]].
Next: review reaction lock/failure semantics and stale cached reaction counters.
Long-pagination, real two-reader latency and native smoothness remain distinct.

C-002 friend lifecycle is verified in [[sessions/2026-11-01-Community-Timeline]]
with3186 tests/64 UI checks. Continue post invalidation catch-up and review
reaction consistency; real two-reader/device/service timing remains open.

Current owner priority: [[sessions/2026-11-01-Community-Timeline]]. C-001 review
realtime routing/catch-up passes3180 tests/18 browser checks. Continue friend
shared loading, post invalidation routing, then review reaction consistency.
This community task supersedes the next-diary suggestion below, not its evidence.

[[sessions/2026-11-01-Logical-Diary-Write-Retry]] closes L-006 with3175 tests/52
browser checks. History-write retry is verified; next separate contract is a
snapshot-only failure after successful history persistence and crash recovery.
No native build or live-service changes authorized by this source audit.

[[sessions/2026-11-01-Logical-Diary-Units]] closes L-005 with3172 tests/60 UI
checks. Next: diary failed-write/retry invariant. Cloud/native acceptance stays
open. The older instruction below to investigate page/volume is superseded.

[[sessions/2026-11-01-Logical-Profile-Zero-Count]] closes L-004 with3165 tests/
42 checks across all layouts. Move to diary page/volume progress next; keep
cloud/device and unreviewed contracts open, no native build.

[[sessions/2026-11-01-Logical-Recommendation-Roundtrip]] closes L-003 with3163
tests/52 UI checks. Three scoped logic repairs complete; next review should move
to a different unreviewed contract, not repeat these fixes or claim all-app safety.

[[sessions/2026-11-01-Logical-Public-Review-Projection]] closes source L-002:
3158 tests/16 browser contract checks. Next is legacy recommendation round trip;
no broad correctness score or live-service/native certification is claimed.

[[sessions/2026-11-01-Logical-Friend-Ratings]] fixes L-001 with3156 tests/40 UI
checks. Requested skill installed and verified; next concrete audit items are
visitor review mapping and legacy negative recommendation round-trip. No build.

[[sessions/2026-11-01-Identity-Text-Work]]: bounded identity normalization reuse
verified with3153 tests/8 browser checks. See aggregate performance report;
next acceptance is controlled cold startup, physical device and provider timing,
not repeating these four repairs or deleting active layouts without evidence.

[[sessions/2026-11-01-Diary-Idle-Work]]: unchanged diary processing removed,
3149 tests/16 browser checks and12 slowed-CPU search checks pass. Full startup
is not yet demonstrably faster; identity normalization/layout still need work.

[[sessions/2026-11-01-Catalog-Classification-Work]]: duplicated classification
removed,3145 tests/44 browser checks and paired1322-record benchmark verified.
Do not re-open the same search fixes as new tasks; continue from measured costs.

[[sessions/2026-11-01-Slow-Media-Recovery]]: managed image recovery verified with
3142 tests/14 browser checks; no native/service mutation. Continue measured
catalog/DOM work, preserve active layouts and do not claim all lag eliminated.

[[sessions/2026-11-01-Home-Reading-Hierarchy]]: أصلح ترتيب تابع القراءة وثبات
الهيدر واتجاه الأرقام؛ أزيل صفر بالمئة المضلل للأعمال المستمرة، وصار حساب
المعروض يتبع الفصول أو الصفحات أو المجلدات المحفوظة.3137 اختبارًا و288 فحص
واجهة؛ لا بيانات حقيقية أو بيلد أو نشر خدمة. قبول الآيفون والخدمات يبقى منفصلًا.

[[sessions/2026-11-01-Home-Reaction-Feedback]]: أصلح توزيع التفاعلات وتأخر
تفاعل المنشور حتى رد الخادم، مع حماية الطلبات والتراجع والتحديث الأحدث.
3122 اختبارًا و192 فحص واجهة؛ تابع القراءة له قبول مستقل موثق أعلاه.
المستخدم يطلب رفع كل إصلاح مثبت إلىGitHub، دون بيلد جديد أو تعديل إنتاج.

[[sessions/2026-10-30-Kitsu-Complete-Pagination]]: أزيل توقف الجلب الصامت بعد
ست صفحات؛ فشل المتابعة يمنع قبول مكتبة ناقصة مع إعادة محاولة واضحة ومنع
تكرار IDs.3057 اختبار مصدر و192 فحص واجهة، إضافة لإعادة قبول CSV في180 حالة
مع تأكيد المظهر الفعلي. القبول الحي والمهام الدائمة بالخادم تبقى منفصلة.

[[sessions/2026-10-30-Import-Written-Reviews]]: استيراد النصوص منGoodreads/CSV
بمعاينة وخيار تعطيله، مع حفظ التقييمات والحالات الحالية ومنع تكرار السجل.
3034 اختبارًا و168 فحص واجهة أولي؛ أعيد القبول في180 حالة مع تأكيد المظهر في
جلسةKitsu التالية. لا نشر عام أو بيلد؛ لا وعود استئناف تلقائي غير منفذ.

[[sessions/2026-10-30-Inbox-Receipt-Scope]] يمنع تأكيد قراءة قديمًا من بدء الطلب
بعد الخروج/تبديل الحساب أو Backend. إصلاح مستقل عن جولة الاتصال المحفوظة في
`0df8087`؛ لا إرسال إشعارات أو بيانات اختبار إلى الخدمة.

30 أكتوبر: أذن المستخدم برفع كل إصلاح مثبت مباشرة إلى GitHub. تحسين الصور
محفوظ في `b322afd`. [[sessions/2026-10-30-Inbox-Reconnect]] يعالج التحديث بعد
الانقطاع، المقروء من جهاز آخر، وتكرار جلب الصندوق محليًا؛3014 اختبارًا و84
فحص واجهة. اختبار الجهازين والإنتاج وحدود الخطط تبقى منفصلة؛ لا بيلد جديد.

## الاستفادة من Supabase Pro

[[sessions/2026-10-30-Supabase-Pro-Adoption]]: فحص الاشتراك والاستهلاك والنسخ
الاحتياطية تم بالقراءة فقط. أصلحنا محليًا تكرار توقيع الصور الخاصة بكاش معزول
قصير العمر. [خطة الخدمات](../docs/SUPABASE_PRO_ADOPTION_2026-10-30.md) تفصل
المتبقي والتكلفة والقبول؛ لا تشغيل Cron/Queues أو تحويل كل الصور أو تغيير
الإنتاج/الفوترة تلقائيًا. ترتيب قبول الواجهات أدناه باقٍ كما هو.

## التنفيذ الحالي للواجهات

[[19-UI-Execution-Control|الحالة الحالية للـ18 ملاحظة والـ27 قسمًا وترتيب التنفيذ]]
هي مرجع العمل بعد تصحيح تكرار الدفعات في29 أكتوبر. الدفعات13–22 كلها تحتF07،
ومتابعة الصور مؤجلة كبند واحد. نفذF08 محليًا في
[[sessions/2026-10-29-Search-Edition-Groups]]، دون دمج IDs أو بيانات المستخدم.
نفذ قبولF12 محليًا في [[sessions/2026-10-29-Library-Shelf-Acceptance]]:
إصلاح ضغط كعب Reader وحجب فتح العمل، مع حفظ الخشب والأعداد والبيانات.
نفذF13 في [[sessions/2026-10-29-Cover-Edition-Choice]] مع108 فحوص متصفح
محلية و2973 اختبار مصدر. أذن المستخدم بحفظ المصدر في GitHub، لا بيلد أو Apple.
التاليF15: قبول صندوق التنبيهات، ثمF16. لا بدء تطوير جديد أثناء نقطة الحفظ.

- [[bugs/LF-066-Rating-First-Completion]]: بتوجيه 18 أكتوبر، نجاح نشر تقييم العمل غير المسجل يضيفه للمكتملة ويحسب التقدم مرة واحدة، مع حماية الموجود والإزالة. [[sessions/2026-10-18-Rating-First-Completion]]؛ 2107 اختبارًا ناجحًا، دون بناء أو اعتماد خدمة/جهاز.

[[18-Progress-Handoff|ملخص التسليم: المنجز والمتبقي وحدود فحص المصدر والجوال والخدمات]]

[[17-Extended-Review-Plan|خطة تطوير التقرير الموسع وربطها بالمصدر الحالي]]

[[13-Project-Story|الرواية]] | [[14-Feature-Coverage|تغطية التطبيق]] |
[[12-Device-Repairs|أدلة الإصلاح]] | [[16-Obsidian-Workflow|طريقة تشغيل الذاكرة]]

## الخطوات المتبقية

![[dashboards/Work.base]]

هذه بنود متابعة محددة، وليست جردًا جديدًا لكل مشكلات التطبيق. العرض يخفي
المغلق منها؛ الملفات المرتبطة أدناه تبقى كسجل أدلة.
السجل التاريخي يبقى في [[12-Device-Repairs]]، ولا ننسخه إلى كل بند.

- [[bugs/LF-003-Frame-Device-QA]]
- [[bugs/LF-009-Gallery-Hydration]]
- [[bugs/LF-010-Character-Editor-Owner]]
- [[bugs/LF-011-Character-Editor-Hydration]]
- [[bugs/LF-012-Character-Editor-Locale]]
- [[bugs/APNS-001-Background-Delivery]]
- [[bugs/APNS-002-Transport-Isolation]]

## جودة المعرفة

![[dashboards/Knowledge.base]]

المراجعة مستحقة بعد 14 يومًا، أو عند عدم وجود `reviewed_on`. هذه سياسة
Lorefy المحلية للتذكير وليست معيار Obsidian أو دليل أن المحتوى خاطئ.
تاريخ تعديل الملف أو تحديث بصمته لا يُعتبر مراجعة لمعناه.
تغيير المصدر المرتبط يستدعي المراجعة فورًا، دون انتظار الموعد.

## تسلسل الجلسات

![[dashboards/Sessions.base]]

الحقل الفارغ يعني غير مسجّل؛ لا ننسخ تاريخ اليوم إلى إيصال قديم.

## وصول مباشر عند غياب عرض Bases

[[10-Open-Questions]] و[[08-Feature-Router]] يعملان بملفات Markdown فقط.

```query
path:bugs [status:open OR needs-device OR needs-service]
```

[[00-Home]] | [[playbooks/Memory-Maintenance]]

- [[bugs/LF-013-Friend-Rating-Rows]]: أُصلح تنسيق التقييم بالمصدر والمتصفح؛ لا تحديث جهاز.

- [[bugs/LF-014-Diary-Position-Defaults]]: افتراضي الصفحة يحترم التقدم المحفوظ والاختيار اليدوي.

- [[bugs/LF-015-Import-UI]]: تباين أزرار الاستيراد وأسماء الحقول؛ إثبات المصدر والمتصفح منفصل عن الجهاز.

- [[bugs/LF-016-Review-Reply-Direction]]: اتجاه حقل الرد يتبع اللغة؛ تاريخ المراجعة مسار مستقل لم يُصلح بهذه الدفعة.

- [[bugs/LF-017-Review-Timestamp]]: التاريخ والوقت يتبعان لغة الواجهة؛ القيم المخزنة ونصوص القارئ لا تتغير.

- [[bugs/LF-018-Reading-Estimate-Labels]]: الساعات موصوفة كتقدير من التقدم المحفوظ، دون تغيير الأرقام.
- [[bugs/LF-019-Statistics-Locale]]: اكتملت ترجمة الإحصاءات وأرقامها واتجاهها بالمصدر والمتصفح.
- [[bugs/LF-020-Statistics-Activity-Dates]]: رُبطت أيام الرسم بتواريخ السجل، مع حفظ الصفر وتمييز غياب البيانات بالمصدر.

- [[bugs/LF-028-Review-Only-Library]]: التهيئة من مراجعة وحدها ممنوعة؛ الحذف مستقل بالمصدر.

- [[bugs/LF-029-Backend-Review-Owner]]: سياق نشر المراجعة وStorage معزول؛ بقية حفظ الملف/الوسائط وفحوص RLS الحقيقية مستقلة.

- [[bugs/LF-030-Profile-Mutation-Owner]]: حفظ الملف والخصوصية والتسجيل معزول بالمصدر؛ اختبارات الخدمة والزائر مستقلة.

- [[bugs/LF-031-Session-Read-Owner]]: قراءة auth ومشاركة الفحص معزولتان حسب السياق؛ اختبارات الدخول الحقيقي مستقلة.

- [[bugs/LF-032-Editorial-Detail-Synopsis]]: استُكملت أوصاف ثلاثة أعمال AR/EN من الناشر؛ العينة لا تغلق جودة بقية الكتالوج. [[sessions/2026-10-17-Editorial-Detail-Synopsis]]

- [[bugs/LF-033-Storage-Operation-Owner]]: نطاق حساب داخل عمليات رفع/توقيع/حذف Storage؛ لا اعتماد RLS أو جهاز. [[sessions/2026-10-17-Storage-Operation-Owner]]

- [[bugs/LF-034-Review-Mutation-Session]]: منع طلب حذف/رد/تفاعل مراجعة قديم من استكمال سلسلة حساب آخر أو إرجاع نجاح متأخر. [[sessions/2026-10-17-Review-Mutation-Session]]

- [[bugs/LF-035-Profile-Relationship-Session]]: عزل متابعة/إلغاء متابعة وحظر/إلغاء حظر الملف حسب حساب الطلب. [[sessions/2026-10-17-Profile-Relationship-Session]]؛ الرؤية الحية منفصلة.

- [[bugs/LF-036-Community-Mutation-Session]]: تثبيت جلسة نشر/رد/تعديل/تفاعل المجتمع ورفض نتيجة بلاغ قديمة؛ [[sessions/2026-10-17-Community-Mutation-Session]]. لا اعتماد الرؤية بالخادم.

- [[bugs/LF-037-Chapter-Review-Session]]: عزل نشر/حذف تقييم الفصل مع بقاء الدرجات والحرق وفلتر المالك؛ [[sessions/2026-10-17-Chapter-Review-Session]].

- [[bugs/LF-038-Notification-Backend-Session]]: عزل تسجيل الجهاز والصندوق والمقروء وقنوات التنبيهات حسب سياق الطلب؛ [[sessions/2026-10-17-Notification-Backend-Session]]. وصول APNs والخادم والجهاز منفصل.

- [[bugs/LF-039-Account-Deletion-Session]]: عزل تأكيد حذف الحساب والطلب المعلّق ونتيجته؛ [[sessions/2026-10-17-Account-Deletion-Session]]. teardown وSDK والخدمة منفصلة.

- [[bugs/LF-040-Session-Teardown-Owner]]: منع تنظيف مفاتيح/monitoring/emit بعمل جلسة قديمة، مع إغلاق قناة التنبيه وflag حسب السياق؛ [[sessions/2026-10-17-Session-Teardown-Owner]]. تكامل تخزين SDK منفصل.

- [[bugs/LF-041-Profile-Read-Session]]: عزل قراءة الملفات والبحث والمتابَعين حسب جلسة المشاهد مع بقاء زيارة الآخرين؛ [[sessions/2026-10-17-Profile-Read-Session]]. الرؤية الحية والجهاز منفصلان.

- [[bugs/LF-042-Feed-Read-Session]]: قراءات المراجعات والمنشورات والأصدقاء والفصول ومرفقاتها تُرفض بعد تغير السياق؛ [[sessions/2026-10-17-Feed-Read-Session]]. الرؤية الحية والجهاز منفصلان.

- [[bugs/LF-043-Search-Alias-Refresh]]: تحديث محتوى الأسماء البديلة في الفهرس compact مع بقاء هوية الطبعة؛ [[sessions/2026-10-17-Search-Alias-Refresh]]. تصحيح الأخطاء الإملائية وفشل المزوّد ما زالا مستقلين.

- [[bugs/LF-044-Import-Request-Session]]: معاينة الاستيراد وتأكيده تخص حساب الفتح والمحاولة الأحدث؛ [[sessions/2026-10-17-Import-Request-Session]]. فشل الحفظ المحلي والخادم والجهاز مستقلون.

- [[bugs/LF-045-Import-Save-Failure]]: فشل الكتابة لا يعلن نجاح الاستيراد، مع تراجع متحقق وإعادة محاولة أو توضيح الحفظ الجزئي؛ [[sessions/2026-10-17-Import-Save-Failure]]. المزامنة والجهاز منفصلان.

- [[bugs/LF-046-Import-CSV-Records]]: قراءة CSV/TSV كسجلات كاملة، دون تحويل أسطر المراجعة لأعمال، ورفض الاقتباس الناقص؛ [[sessions/2026-10-17-Import-CSV-Records]]. فحص Cloud/الجهاز مستقل.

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

- [[bugs/LF-060-Image-Source-Lifecycle]]: حماية الصور تتجدد مع الرابط وإعادة المحاولة، وتلغي callbacks القديمة والمؤقت عند نجاح/إزالة الصورة؛17حالة جديدة،117مرتبطة،1977كاملة و4حالات Chrome؛ [[sessions/2026-10-18-Image-Source-Lifecycle]]. رفع الصور والأذونات الحية مستقلان.

- [[bugs/LF-061-Review-Image-Failure]]: فشل قراءة/فتح/تجهيز صورة المراجعة يظهر AR/EN دون فقد المسودة أو الصور السابقة، مع منع callbacks المتأخرة؛23حالة جديدة،163مرتبطة،2000كاملة و5حالات Chrome؛ [[sessions/2026-10-18-Review-Image-Failure]]. صور البروفايل والأذونات والرفع الحي مستقلة.

- [[bugs/LF-062-Profile-Image-Editor]]: صور البروفايل والحفظ مرتبطان بمالك ونسخة المحرر وأحدث اختيار؛ فشل التجهيز ظاهر ولا تسقط النتائج القديمة على مسودة/حساب جديد؛37حالة جديدة،304مرتبطة،2037كاملة و5حالات Chrome؛ [[sessions/2026-10-18-Profile-Image-Editor]]. لا إلغاء أو اعتماد لكتابة خدمة حية.

- [[bugs/LF-063-Invalid-Image-Fallback]]: البديل المخصص التالف ينتقل مرة إلى SVG محلي مناسب للغلاف أو الصورة الشخصية؛ مهلة مستقلة وعزل callbacks وإلغاء عند الاستبدال/الإزالة، مع بقاء منتقي الأغلفة خطأً دون صورة مولّدة؛11حالة جديدة،188مرتبطة،2048كاملة و5حالات Chrome؛ [[sessions/2026-10-18-Invalid-Image-Fallback]]. الرفع وأذونات الجهاز والخدمة مستقلان.

- [[bugs/LF-064-Image-Preparation-Deadline]]: مهلة إجمالية 30 ثانية لتجهيز صور البروفايل ومرفقات المراجعة،مع رسالة AR/EN وحماية الصورة والنص السابقين ومنع النتائج المتأخرة؛ 28 حالة جديدة،343 مرتبطة،2076 كاملة و7 حالات Chrome منها مؤقت حقيقي؛ [[sessions/2026-10-18-Image-Preparation-Deadline]]. Photos والرفع والجهاز والخدمة مستقلة.

- [[bugs/LF-065-Runtime-Cleanup]]: ملخص كتالوج2,991 بايت وتحميل فهرس المعرّفات عند الحاجة،مع إزالة كود اختصار متقاعد وتنسيقاته وتوثيق المسؤوليات؛موارد بداية الرئيسية أقل29.06% في Chrome المعزول؛15 اختبارًا جديدًا،180مرتبطة و2091كاملة؛ [[sessions/2026-10-18-Runtime-Cleanup]]. حجم التثبيت وFPS والجهاز والخدمة مستقلان.

- [[sessions/2026-10-29-Jikan-Retirement]]: Jikan retirement repaired in source and compatibility Edge route; installed-app delivery and progressive search latency remain open. No native release or production-data writes.

2026-10-29 owner priority: [[sessions/2026-10-29-Search-Performance]] supersedes the earlier checkpoint-only pause for the authorized performance/GitHub repair.2990 tests and local AR/EN browser checks pass; first-result and CPU improvements are measured. Native delivery/device timing remain open and need separate release authorization.

- [[sessions/2026-10-29-Supabase-Pro-Optimization]]: deployed targeted Pro database optimization, verified query plans and cleared four missing-FK/two identity-initplan findings. Follow up Jikan 502, Apple authorization 503 configuration, Google Books 429 and Auth pool strategy if compute changes; existing security patch stays local.

Same-day integration: the server optimization's initial Jikan failure/inference
is superseded by [[sessions/2026-10-29-Jikan-Retirement]], and its separate search
latency follow-up has source/browser evidence in [[sessions/2026-10-29-Search-Performance]].
Apple server configuration, physical-device acceptance and installed-client
release delivery remain open. Applied SQL history is preserved, not replayed.

2026-10-30 owner priority: [[sessions/2026-10-30-Search-Audit]] completes the authorized agentic source/search audit and direct GitHub handoff with3111tests and browser evidence. Gateway error-cache changes are tested source only; live remainsv14. Google dailyquota and optional-provider production access remain unresolved, with native delivery/device acceptance separate. Existing unrelated UI queue is not closed by this work.
