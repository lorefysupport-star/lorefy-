---
kind: verification
status: maintained
---
# Verification Recipes and Evidence

2026-12-02 source checkpoint: [[sessions/2026-12-02-Source-Cleanup]],
**3,645/3,645** Node tests, zero failures. Playwright passed the Home timeline,
local image upload flows, and the six share templates. Both iOS web mirrors
matched the changed assets. This is source and browser evidence, not a new
native build, live-service check, or device certification.

2026-10-18 owner-reported Berserk follow-up:
[[sessions/2026-10-18-Rating-First-Completion]], **2107/2107**, zero failures.
The local demo retained 2 completed / 804 chapters / 161 estimated hours after
republishing and reload. Existing reading choices remain protected; no build,
installed-device update or live-service certification.

Latest completed source follow-up: [[sessions/2026-10-17-Notification-Backend-Session]],
**1566/1566 passing tests**, zero failures, 2026-10-17. Isolated AR/EN demo
home opened without pageerrors; backend/index/sw hashes match both native web
copies. Live RLS/APNs/installed-device evidence remains separate.

Latest profile follow-up: [[sessions/2026-10-17-Profile-Mutation-Owner]],
1374/1374 tests passed. Profile/privacy/onboarding results are bound to their
opening account. Supabase project inspection was denied by the connector;
no live profile, RLS or installed-device certification is claimed.


Latest backend follow-up: [[sessions/2026-10-17-Backend-Review-Owner]],
1357/1357 passing source tests. Storage token/owner and review request stages
are guarded; no live Storage/RLS certification or request rollback is claimed.


Latest source follow-up: [[sessions/2026-10-17-Review-Library-Lifecycle]],
1343/1343 tests passed; no implicit completion from review-only state. Deletion
preserves all five statuses and exact checkpoints. Isolated browser reload
retained the review with empty library/progress. No device/cloud certification.


Latest review editor/image receipts (2026-10-17):
[[sessions/2026-10-17-Review-Editor-Owner]] and
[[sessions/2026-10-17-Review-Image-Owner]], 1335 source tests passed, 0 failed.
The current handoff and its fresh verification are in [[18-Progress-Handoff]].
No new installed-device or service certification follows from these results.

Earlier review-mutation receipts: [[sessions/2026-10-16-Review-Progress-Independence]]
and [[sessions/2026-10-17-Review-Response-Owner]]. Final source suite: 1318 passed,
0 failed; deferred mutation tests cover account/session changes. An isolated
demo publication/reload retained Reading and 90 pages. No live request, native
installation or authorization certification follows from these source results.

Latest calendar/activity receipt: [[sessions/2026-10-16-Statistics-Activity-Dates]],
base `47a3861` plus LF-020: 1,283 passing full-suite tests and 15 focused
memory/activity tests. EN 440px and AR 320px source previews expose matching
Gregorian dates. Timezone/non-Friday cases are unit evidence; no phone update.

Latest statistics-locale receipt: [[sessions/2026-10-16-Statistics-Locale]],
base `9f972ae` plus LF-019: 1,272 passing tests; AR/EN 320px light and EN
440px dark source previews. No installed-device update; calendar-day mapping
remains [[bugs/LF-020-Statistics-Activity-Dates]].

Latest estimate-copy receipt: [[sessions/2026-10-16-Reading-Estimate-Labels]],
base `5c07689` plus LF-018: 1,265 passing source tests; owner/statistics at
320px AR/EN and independent visitor fixture at 440px. No device update;
remaining statistics localization is [[bugs/LF-019-Statistics-Locale]].

Latest installed-device receipt: [[sessions/2026-10-16-Native-Touch-Audit]],
existing Build 35. Actual mirror taps and swipes navigated profile, library,
work/list details and import entry/exit; 13 local control/guard tests passed.
No native build, installation, full source-suite rerun or live-data edit occurred.
This does not close LF-002 or all-frame device QA.

Latest source/browser receipt: [[sessions/2026-10-16-Review-Timestamp]], base
`3451cc2` plus LF-017: 1,256 passing tests and AR/EN review date/time verified
in isolated Chromium at 390x844. This does not certify a new installed iPhone app.

Latest source/browser receipt: [[sessions/2026-10-16-Review-Reply-Direction]],
base `7907d05` plus LF-016: 1,250/1,250 passing tests; EN/440px and AR/320px
reply input direction verified without submitting replies. Native keyboard,
VoiceOver and review-date localization are not certified by this receipt.

Latest source/browser receipt: [[sessions/2026-10-16-Import-UI]], base `80ba6b5`
plus LF-015: 1,249/1,249 passing source tests, AR/EN import UI evidence at
320px/440px across light/dark samples. No actual import or native update;
physical connection was unavailable during this check.

Latest source/browser receipt: [[sessions/2026-10-16-Diary-Position-Defaults]],
base 6708c2a plus LF-014: 1,246/1,246 passing tests. LF-013 also passed
80 browser layout cases; Arabic/English diary page save, reload and spoiler
reveal/hide passed in isolated demo contexts. No native build or device update.


Latest source/browser receipt: [[sessions/2026-10-16-Character-Editor-Locale]],
base `ac2285f` plus patch: 1,236 passing tests. Separately, the authorized single
push has correlated APNs acceptance plus owner-confirmed outside-app receipt and
correct inbox tap target: [[sessions/2026-10-16-Authorized-Push-Check]].
This does not certify every notification event or deploy the transport patch.

Latest source/browser receipt: [[sessions/2026-10-15-Character-Editor-Hydration]],
base `c2da5fd` plus its patch: 1,231 passing tests. Arabic 320px recovery and
English 390px recovery/save used synthetic in-memory data, not a live account.

Latest source receipt: [[sessions/2026-10-15-Character-Editor-Owner]], based on
`fee2dc6` plus its patch: 1,225 passing tests and eight new owner/async regression
cases. No native build, installation, Apple upload or service deployment.

Latest repair receipts: [[sessions/2026-10-15-Gallery-Hydration-Repair]] (1,213
passing tests) and [[sessions/2026-10-15-Push-Transport-Repair]] (1,217 passing
tests). The latter is based on `ae66e5b` plus the source-only transport patch.
No new native binary or Edge Function deployment was performed. The source tests
and isolated browser fixture do not close physical-device/APNs display checks.

Latest local-memory workflow receipt: [[sessions/2026-10-15-Obsidian-Research]].
On source base `1950599` plus that workflow change, `npm test` passed 1,204 tests
with no failures, skips or cancellations; focused memory/workflow tests passed
23 cases. Audit: 65 connected notes, 498 source files, fresh, no issues. Obsidian
1.14.4 CLI queried all three native Bases successfully. This did not create a
native build or verify production-service delivery.

Current source sync: GitHub main `64e4e63`, followed by saved-character-count
repair `628c701`, cache regression alignment `57db5ed`, and generated catalog
metadata synchronization `a76afff`. [[sessions/2026-10-15-Source-Reorganization]] owns the current
verification receipt. [[sessions/2026-10-15-GitHub-Sync]] describes an earlier
integration, not the current test run. No new native build is authorized.

## Earlier source integration verification, 2026-10-15

On `a76afff` with the documentation reorganization and preserved local Build 35
settings, `npm test` exited 0: 1,198 passed, 0 failed, skipped or cancelled.
This includes the shipped-web-asset synchronization contract, not a native build.
The final receipt and earlier failures resolved in this run are recorded in
[[sessions/2026-10-15-Source-Reorganization]]. Memory audit: 59 notes, 497 indexed
source files, fresh snapshot, no broken links, orphan notes or duplicate groups.
Physical-device delivery, permissions, performance and deployment remain separate
checks; see [[10-Open-Questions]] and [[14-Feature-Coverage]].

## Core commands

```text
npm test
node --test tests/frame-motion.test.js tests/profile-decoration.test.js
node --test tests/reading-metrics-stability.test.js tests/paid-collections.test.js
node --test tests/project-memory.test.js
node qa/all-profile-banner-browser.cjs
node qa/frame-chrome-browser.cjs
node qa/original-frame-fit-browser.cjs
node qa/public-profile-layout-browser.cjs
npm run memory:check
npm run memory:audit
git diff --check
```

Browser scripts require the established local server at port 8795. Use isolated
headless contexts for applying/removing test decorations; never change the
user's saved appearance to exercise a fixture matrix.

## Historical baseline, not a live test result

At source commit `716da602995a3130ba9eec6e2efc8b055658f3a0`, the frame handoff
recorded 1,076 passing unit tests, 39 supported collections, 468 owner/visitor
layouts and 234 searches, plus 340 frame-fit, 144 chrome and 80 public-profile
layout cases. See [frame evidence](../docs/FRAME_GEOMETRY_20261012.md).

These counts are a dated baseline. After a pull or change, run the relevant
tests again; do not present this note or the generated snapshot as fresh proof.

## Historical memory verification

On 2026-10-14, source `524203c` plus preserved local Build 35 and memory changes
passed 1,119 tests, including 17 focused memory tests. Memory audit reported
47 connected notes and 478 indexed source files with no link/freshness/duplicate
issues. See [[sessions/2026-10-14-Project-Brain]] for commands and limitations.
This becomes historical as soon as the source or environment changes.

## Completion gate

2026-10-17 source repairs: [[sessions/2026-10-17-Review-Editor-Owner]] records
1328 passing tests; [[sessions/2026-10-17-Review-Image-Owner]] records the later
1335-test run (0 failures), matching selective web copies and local demo checks.
These are source results, not installed-device or live-backend certification.

Record the command, exit code, date, source commit and working-tree changes,
actual result, evidence path and remaining limitations. Synchronize any changed
runtime assets and compare source/generated hashes. A memory-only change does
not require shipping this vault in the application.

[[00-Home]] | [[04-Current-State]] | [[06-Known-Risks]]

## Session read owner verification — 2026-10-17

LF-031 source on d803865 plus patch passed **1384/1384**, zero failures, exit 0.
Evidence: `D:/LorefyDevelopment/QA/remaining-repairs-20261017/session-owner-full-tests.txt`.
[[sessions/2026-10-17-Session-Read-Owner]] records scope and limits.
Backend/index/sw copies match ios-web and native public; this is source validation,
not device or production RLS certification.

## Editorial description batch — 2026-10-17

On 8d75726 plus LF-032 patch, full rerun passed **1387/1387**, zero failures,
exit 0. Initial 1386/1387 run found missing work-board links in the new note;
links corrected, workflow 4/4 and full rerun passed. Evidence: `D:/LorefyDevelopment/QA/remaining-repairs-20261017/editorial-detail-final-tests.txt`.
[[sessions/2026-10-17-Editorial-Detail-Synopsis]] records publisher sources and
local browser results. Four repaired web files match both native web copies
by SHA-256. This does not certify installed native UI, live service or all metadata.

## Storage operation ownership — 2026-10-17

LF-033 on e02ef95 plus patch: **1411/1411 passed**, zero failures, exit 0.
24 regressions (23 failed before patch), 67/67 related cases. Evidence: `D:/LorefyDevelopment/QA/remaining-repairs-20261017/storage-owner-full-tests.txt`.
[[sessions/2026-10-17-Storage-Operation-Owner]] documents scope and limits; no live service/device certification.

## Review mutation session ownership — 2026-10-17

LF-034 on 20fca00 plus patch: **1431/1431 passed**, zero failures, exit 0.
20 regressions (18 failed before patch); 75/75 related cases. Evidence: `D:/LorefyDevelopment/QA/remaining-repairs-20261017/review-mutation-full-tests.txt`.
Isolated demo home 390px had no pageerrors. No live account mutations/device certification.
[[sessions/2026-10-17-Review-Mutation-Session]] records the remaining cleanup atomicity and service boundary.

## Profile relationship ownership — 2026-10-17

LF-035 on 73447e3 plus patch: **1476/1476 passed**, zero failures, exit 0.
45 regressions (36 failed before patch), 84/84 related cases. Evidence: `D:/LorefyDevelopment/QA/remaining-repairs-20261017/profile-relationship-full-tests.txt`.
backend/index/sw SHA-256 match both native web copies. No live follow/block writes,
RLS/visibility certification or new native binary. [[sessions/2026-10-17-Profile-Relationship-Session]].

## Community request ownership — 2026-10-17

LF-036 on d801080 plus patch: **1503/1503 passed**, zero failures, exit 0.
27 regressions (25 failed before), 80/80 related. Actual Chrome with isolated
localStorage/auth/RPC rejected an old request before RPC and retained current reply parent.
Evidence: `D:/LorefyDevelopment/QA/remaining-repairs-20261017/community-mutation-full-tests.txt`
and community-mutation-browser.json. [[sessions/2026-10-17-Community-Mutation-Session]].
No production operation or installed-device certification.

## Chapter review request ownership — 2026-10-17

LF-037 on e629e43 plus patch: **1526/1526 passed**, zero failures, exit 0.
23 regressions (18 failed before), 56/56 related. Exact quarters, zero for
comment-only, spoiler flag and owner-scoped deletion remain verified.
Evidence: `D:/LorefyDevelopment/QA/remaining-repairs-20261017/chapter-session-full-tests.txt`.
[[sessions/2026-10-17-Chapter-Review-Session]]. No live writes, RLS or installed-device certification.

## Notification Backend and channel ownership — 2026-10-17

LF-038 on 271f6ad plus patch: **1566/1566 passed**, zero failures, exit 0.
First 37 new cases had 34 failures; final 40 cases and related 64/64 passed.
Evidence: `D:/LorefyDevelopment/QA/remaining-repairs-20261017/notification-backend-full-tests.txt`.
Isolated home AR/EN and matching source/native web assets are recorded in
[[sessions/2026-10-17-Notification-Backend-Session]]. No live push send, service deployment or native build.

## Account deletion request isolation — 2026-10-17

LF-039 on c4b07e7 plus patch: **1579/1579 passed**, zero failures, exit 0.
First 12 cases had 11 failures; final 13 and related 22/22 passed.
Evidence: `D:/LorefyDevelopment/QA/remaining-repairs-20261017/account-deletion-session-full-tests.txt`.
[[sessions/2026-10-17-Account-Deletion-Session]]. All deletion/sign-out calls mocked; no live account deletion,
SDK-internal teardown or installed-device certification.

## Local teardown ownership — 2026-10-17

LF-040 on 5e0c700 plus patch: **1610/1610 passed**, zero failures, exit 0.
First 28 new cases had 26 failures; final 31 and related 109/109 passed.
Actual Chrome isolated localStorage retained the new account after an old logout,
then current logout cleared it. Evidence: `D:/LorefyDevelopment/QA/remaining-repairs-20261017/session-teardown-full-tests.txt`
and session-teardown-browser.json. [[sessions/2026-10-17-Session-Teardown-Owner]].
SDK transport mocked; live SDK/auth storage and physical device remain separate.

## Profile requester reads — 2026-10-17

LF-041 on 05cfd24 plus patch: **1645/1645 passed**, zero failures, exit 0.
35 new cases (32 failed before); focused 77/77. Isolated Chrome rejected old
profile reads before another RPC and accepted current search. Evidence in
D:/LorefyDevelopment/QA/remaining-repairs-20261017/profile-read-full-tests.txt
and profile-read-browser.json. [[sessions/2026-10-17-Profile-Read-Session]]. No live RLS/device claim.

## Feed requester reads — 2026-10-17

LF-042 on 539b15d plus patch: **1695/1695 passed**, zero failures, exit 0.
50 new cases (initial 49: 38 failed), related 171/171; isolated Chrome rejects
old review results before a profile fetch and current posts work.
Evidence: D:/LorefyDevelopment/QA/remaining-repairs-20261017/feed-read-full-tests.txt
and feed-read-browser.json. [[sessions/2026-10-17-Feed-Read-Session]]. No production/device claim.

## Search alias refresh — 2026-10-17

LF-043 on 38bc374 plus patch: 15 new cases (14 failed before), **74/74 focused passed**.
Chrome isolated Arabic alias replacement and stable ID/index reuse passed; six
canonical/ios-web/native public assets SHA-256 matched. Evidence in
D:/LorefyDevelopment/QA/remaining-repairs-20261017/search-alias-focused.txt
and search-alias-browser.json. [[sessions/2026-10-17-Search-Alias-Refresh]]. This patch has
focused evidence; prior full 1695/1695 belongs to the LF-042 source.

## Import preview scope — 2026-10-17

LF-044 on e10f3d5 plus patch: **118/118 focused passed**, with 20 new cases
(initial 17: 16 failures). Chrome isolated real DOM/localStorage blocked stale
confirmation and retained a valid retry and fractional score. Evidence:
D:/LorefyDevelopment/QA/remaining-repairs-20261017/import-session-focused.txt
and import-session-browser.json. Full first run 1728/1730, second 1730/1731:
cache integration and obsolete version assertions were corrected and their
focused tests passed; these runs are not relabeled as a full pass.
[[sessions/2026-10-17-Import-Request-Session]]. No live service/device claim.

## Import save failure — 2026-10-17

LF-045 on 8001097 plus patch: **86/86 focused passed**, 7 unit cases (6 failed before)
and 2 UI cases. Chrome isolated actual Web Storage retained previous raw values
after a forced write failure, then explicit retry succeeded. Evidence in
D:/LorefyDevelopment/QA/remaining-repairs-20261017/import-save-focused.txt
and import-save-browser.json. [[sessions/2026-10-17-Import-Save-Failure]]. A failed rollback
is distinctly reported; no atomic multi-key/cloud/device guarantee.

## CSV/TSV and integrated source verification — 2026-10-17

LF-046 on ca18a18 plus patch: **1751/1751 full passed**, zero failures, exit 0
(239320ms), focused 138/138. This includes LF-043/044/045 and the cache/test
compatibility repairs. Eleven CSV cases (initial nine: six failed).
Chrome imported actual QA files through FileReader/preview/confirmation: TSV
with leading blank lines preserves statuses and 4.25/3.5; a multiline Goodreads
review is a single record, with no phantom work. SHA-256 matched growth/index/sw
in all three trees. Evidence: D:/LorefyDevelopment/QA/remaining-repairs-20261017/
csv-record-full-tests.txt and csv-record-browser.json. [[sessions/2026-10-17-Import-CSV-Records]].
No real provider account, production sync or physical-device certification.

## Source summary batch and provenance label — 2026-10-17

LF-047 on ace871c plus patch: 8 new cases, focused **111/111**, browser AR/EN
visible descriptions and source labels; source-attribution-browser.json.
Pre-label full 1757/1757; final full 1758/1759 found native catalog asset
parity. The existing runtime-config test regenerated catalogs/ios-web. Diff
review found exactly one changed work (Nimona synopsis fields), unchanged
121920 records, search index sourceHash only. Three specific generated assets
synced and SHA-256 matched; parity test **1/1**, follow-up contracts **30/30**.
Evidence: D:/LorefyDevelopment/QA/remaining-repairs-20261017/editorial-next-*.
[[sessions/2026-10-17-Source-Summary-Batch]]. Full failed run remains historical; isolate
the mutating config test before repeating it. No native build/service claim.

## Read-only test preparation — 2026-10-17

LF-048 on 65e9339 plus patch: **1760/1760 full passed**, zero failures, exit 0
(58428ms), focused 15/15. The isolation regression failed before and now
observes zero builder commands. SHA-256 and mtime of nine generated/runtime
files were identical before/after the full suite. Evidence in
D:/LorefyDevelopment/QA/remaining-repairs-20261017/test-isolation-full-tests.txt
and test-isolation-files-before/after.json. [[sessions/2026-10-17-Test-Preparation-Isolation]].
The full result includes LF-047 summaries/labels and the reviewed native asset
parity fix, superseding the failed parity run without relabeling its history.
No native build, production config write or service deployment.

## Travel, fiction and graphic memoir summaries — 2026-10-17

LF-049 on 446b544 plus patch: **1766/1766 full passed**, zero failures, exit 0
(58320ms), focused 73/73. Six new cases (three failed before), and actual
local app AR/EN descriptions/source links visible on six pages. Selective
part04 update changes only El Deafo synopsis fields; 162 other shards untouched,
record count 121920 retained, eight assets match SHA-256 across three trees.
Generated files retain hashes and mtime during the suite. Evidence:
D:/LorefyDevelopment/QA/remaining-repairs-20261017/editorial-next2-*.
[[sessions/2026-10-17-Travel-Fiction-Summaries]]. No full generator, build, account or service write.

## Fixed book sample summaries — 2026-10-17

LF-050 on 6029d87 plus patch: **1803/1803 full passed**, zero failures, exit 0
(58643ms), focused 110/110. Thirty-seven new cases (19 failed before); all
24 curated book cards have attributed AR/EN summaries. Actual local Chrome
verified 36 detail/language pages and source URLs. No runtime shard contains
the 18 bootstrap IDs, so no catalog/index generation or mutation was needed;
five source assets match across three trees, monitored generated files retain
hashes and mtime. Evidence: D:/LorefyDevelopment/QA/remaining-repairs-20261017/books-fixed-*
and book-sample-hydrated-before.json. [[sessions/2026-10-17-Book-Sample-Summaries]]. Presence/source
review does not certify contributor roles, edition years, covers or rights.

- [[bugs/LF-051-Novel-Sample-Summaries]]: أوصاف موثقة للروايات الـ18 المتبقية؛ جميع روايات العينة الـ23 لها AR/EN، و36 صفحة/لغة مفحوصة؛ [[sessions/2026-10-17-Novel-Sample-Summaries]]. حفظ هوية العمل والطبعة والتقدم، مع بقاء الحقوق والمراجعة الببليوغرافية منفصلتين.

- LF-051: **1840/1840** في الفحص الكامل، صفر فشل، exit 0؛ الدليل novels-full-tests.txt. [[sessions/2026-10-17-Novel-Sample-Summaries]]

- [[bugs/LF-052-Comic-Sample-Summaries]]: استُكملت أوصاف الكوميكس الـ21 المتبقية؛ جميع كوميكس العينة الـ24 لها AR/EN، مع 42 صفحة/لغة وفصل وصف المجلد الثاني عن العدد الثاني؛ [[sessions/2026-10-17-Comic-Sample-Summaries]]. مصدر Peanuts فهرس Open Library، لا تحقق ناشر؛ حقوق الصور والطبعات مستقلة.

- LF-052: **1883/1883** كاملة، صفر فشل، exit 0؛ الدليل comics-full-tests.txt. [[sessions/2026-10-17-Comic-Sample-Summaries]]

- [[bugs/LF-053-Catalog-Search-Retry]]: فشل الفهرس أو جزء نتائج لا يتحول إلى «لا توجد نتائج»؛ زر retry يعيد نفس البحث والنوع، والأجزاء الناجحة تبقى محملة؛ [[sessions/2026-10-18-Catalog-Search-Retry]]. لا تصحيح إملائي أو اختبار مزود/جهاز حي ضمن هذه الدفعة.

- LF-053: **1894/1894** كاملة نهائية، صفر فشل، exit 0؛ search-retry-full-tests-final.txt. الملفات الـ9 المراقبة بقيت SHA-256 وmtime كما كانت. [[sessions/2026-10-18-Catalog-Search-Retry]]

- [[bugs/LF-054-Catalog-Search-Deadline]]: مهلة محدودة لـWorker وفهرس البحث البديل، مع إلغاء الطلب وإهمال رسائل Worker القديم؛ [[sessions/2026-10-18-Catalog-Search-Deadline]]. تعليق raw shard وتصحيح الإملاء والمزوّد والجهاز بوابات مستقلة.

- LF-054: **1903/1903** كاملة، صفر فشل، exit 0؛ search-deadline-full-tests.txt (183712ms). [[sessions/2026-10-18-Catalog-Search-Deadline]]

- [[bugs/LF-055-Catalog-Shard-Deadline]]: جزء كتالوج صامت يحرر طابور التحميل بعد مهلة؛ retries معزولة عن callbacks القديمة، مع إبقاء تحميل الأجزاء الناجحة؛ [[sessions/2026-10-18-Catalog-Shard-Deadline]]. ليست مهلة إجمالية لكل الكتالوج أو اعتماد أداء الجهاز.

- LF-055: **1911/1911** كاملة، صفر فشل، exit0؛ shard-deadline-full-tests.txt. [[sessions/2026-10-18-Catalog-Shard-Deadline]]

- [[bugs/LF-056-Search-Field-Lifecycle]]: كتابة البحث لا تُفقد عند تحديث النتائج، مع اتجاه النص التلقائي وزر مسح مسمّى يعيد التركيز؛ [[sessions/2026-10-18-Search-Field-Lifecycle]]. محرر المفضلة الحالي حقل مستقل؛ استكمل [[bugs/LF-057-Editor-Search-Direction]] اتجاهه.

- LF-056: **1919/1919** كاملة نهائية، صفر فشل، exit0؛ search-field-full-tests-final.txt (177119ms). [[sessions/2026-10-18-Search-Field-Lifecycle]]

- [[bugs/LF-057-Editor-Search-Direction]]: اتجاه بحث مفضلة الأعمال والشخصيات يتبع النص في الواجهتين؛ 8 حالات متصفح و110 اختبارات مرتبطة؛ [[sessions/2026-10-18-Editor-Search-Direction]]. لا تغيير للترتيب أو الحفظ.

- [[bugs/LF-058-Search-Typo-Suggestions]]: اقتراحات عناوين AR/EN لتعديل حرف واحد، يختارها القارئ دون دمج الطبعات؛30حالة جديدة و131مرتبطة و1949كاملة و6حالات Chrome؛ [[sessions/2026-10-18-Search-Typo-Suggestions]]. «الكل» العربي يحتاج إصلاحاً منفصلاً؛ لا اعتماد جهاز أو مزود حي.

- [[bugs/LF-059-All-Format-Search]]: فلتر All/الكل يبحث في الأنواع الثمانية بدلاً من سقوط العربية إلى Manga؛11حالة جديدة،179مرتبطة،1960كاملة و4حالات Chrome؛ [[sessions/2026-10-18-All-Format-Search]]. بداية التصفح وقيود النوع المحدد محفوظة.

- [[bugs/LF-060-Image-Source-Lifecycle]]: حماية الصور تتجدد مع الرابط وإعادة المحاولة، وتلغي callbacks القديمة والمؤقت عند نجاح/إزالة الصورة؛17حالة جديدة،117مرتبطة،1977كاملة و4حالات Chrome؛ [[sessions/2026-10-18-Image-Source-Lifecycle]]. رفع الصور والأذونات الحية مستقلان.

- [[bugs/LF-061-Review-Image-Failure]]: فشل قراءة/فتح/تجهيز صورة المراجعة يظهر AR/EN دون فقد المسودة أو الصور السابقة، مع منع callbacks المتأخرة؛23حالة جديدة،163مرتبطة،2000كاملة و5حالات Chrome؛ [[sessions/2026-10-18-Review-Image-Failure]]. صور البروفايل والأذونات والرفع الحي مستقلة.

- [[bugs/LF-062-Profile-Image-Editor]]: صور البروفايل والحفظ مرتبطان بمالك ونسخة المحرر وأحدث اختيار؛ فشل التجهيز ظاهر ولا تسقط النتائج القديمة على مسودة/حساب جديد؛37حالة جديدة،304مرتبطة،2037كاملة و5حالات Chrome؛ [[sessions/2026-10-18-Profile-Image-Editor]]. لا إلغاء أو اعتماد لكتابة خدمة حية.

- [[bugs/LF-063-Invalid-Image-Fallback]]: البديل المخصص التالف ينتقل مرة إلى SVG محلي مناسب للغلاف أو الصورة الشخصية؛ مهلة مستقلة وعزل callbacks وإلغاء عند الاستبدال/الإزالة، مع بقاء منتقي الأغلفة خطأً دون صورة مولّدة؛11حالة جديدة،188مرتبطة،2048كاملة و5حالات Chrome؛ [[sessions/2026-10-18-Invalid-Image-Fallback]]. الرفع وأذونات الجهاز والخدمة مستقلان.

- [[bugs/LF-064-Image-Preparation-Deadline]]: مهلة إجمالية 30 ثانية لتجهيز صور البروفايل ومرفقات المراجعة،مع رسالة AR/EN وحماية الصورة والنص السابقين ومنع النتائج المتأخرة؛ 28 حالة جديدة،343 مرتبطة،2076 كاملة و7 حالات Chrome منها مؤقت حقيقي؛ [[sessions/2026-10-18-Image-Preparation-Deadline]]. Photos والرفع والجهاز والخدمة مستقلة.

- [[bugs/LF-065-Runtime-Cleanup]]: ملخص كتالوج2,991 بايت وتحميل فهرس المعرّفات عند الحاجة،مع إزالة كود اختصار متقاعد وتنسيقاته وتوثيق المسؤوليات؛موارد بداية الرئيسية أقل29.06% في Chrome المعزول؛15 اختبارًا جديدًا،180مرتبطة و2091كاملة؛ [[sessions/2026-10-18-Runtime-Cleanup]]. حجم التثبيت وFPS والجهاز والخدمة مستقلان.
