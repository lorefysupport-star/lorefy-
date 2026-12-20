---
kind: system
status: source-reviewed
date: 2026-10-14
aliases: ["آيفون", "بيلد", "تست فلاي", "ios", "TestFlight", "safe area", "release"]
---
# غلاف iOS والتحزيم

20 December 2026 · [[sessions/2026-12-20-Android-Help]] · Help URLs updated for the next Android build. The existing Play binary was not replaced.

17 December 2026 · [[sessions/2026-12-17-Mobile-Handoff]] · Use android/start for com.lorefy.reader 41. The closed-test page supersedes the original internal-only plan. Confirm current Play eligibility and real-device login separately.

[[sessions/2026-12-14-Apple-Beta-40]] records the current iOS build, repeatable
catalog preparation, simulator checks, dependency audit and remaining evidence
needed from the service and a signed device. It also records the internal
distribution profile and the pending-sync risk when upgrading from Build 39.

[[sessions/2026-11-14-Final-Prebuild]] rechecks current source and both native
web mirrors, fixes empty-Library hit testing, and separates3610 green source
tests from live Apple web OAuth failure and privacy/rights/device release gates.

[[sessions/2026-11-02-Prebuild-Repairs]] pins patched glob/minimatch only under
the dev-only rimraf dependency. CLI/native Capacitor remain8.4.3; cancellation
and cleanup compatibility,3361 tests and npm audit pass. This source-tooling
repair creates no binary and does not close privacy, rights or device gates.

[[sessions/2026-10-21-Private-TestFlight-Candidate]] records the owner-authorized
private candidate 36 from 3894356. Apple processed it as Missing Compliance;
the loaded build detail confirms zero groups and zero individual testers.
Before enabling testing, review pre-existing automatic internal access so it
cannot violate the owner's zero-tester constraint. Privacy/rights remain unverified.

المنتج الحالي HTML/CSS/JavaScript داخل Capacitor/Swift، وليس إعادة كتابة
Expo React Native. EAS للبناء والتقديم. لا تستنتج حالة Apple الحية من
ملف version أو من نجاح أمر محلي.

## سلسلة المصدر

source → [prepare-ios-web](../../tools/prepare-ios-web.mjs) → `ios-web/` →
Capacitor copy/sync → `ios/App/App/public/` → Xcode/EAS → معالجة Apple.
قائمة runtime مسموحة، وتولد إعداد العميل الآمن؛ خزنة الذاكرة وQA ليست runtime.
إذا كانت المهمة memory-only فلا حاجة إلى copy/sync أو IPA جديدة.

## الحدود الأصلية

[AppDelegate](../../ios/App/App/AppDelegate.swift)،
[SceneDelegate](../../ios/App/App/SceneDelegate.swift)،
[auth crypto](../../ios/App/App/LorefyAuthCrypto.swift)،
[native photos](../../backend/lorefy-native-photos.js)،
[native runtime](../../backend/lorefy-native-runtime.js) وجسور OAuth/StoreKit
تربط الأذونات والصور والدخول والروابط والإشعارات. safe areas تشمل الهيدر
والتنقل؛ معاينة الهاتف لا تحاكي كل keyboard/notch/OS presentation.

## الإصدار

- [app.json](../../app.json) و[Xcode project](../../ios/App/App.xcodeproj/project.pbxproj) يجب أن يتفقا في رقم build.
- [Info.plist](../../ios/App/App/Info.plist) و[privacy manifest](../../ios/App/App/PrivacyInfo.xcprivacy) ليستا وحدهما إقرار مراجعة خصوصية مكتملًا.
- [eas.json](../../eas.json) إعداد بناء؛ ليس إذن تشغيل upload.
- [archives](../../archives/) و[build34](../../build34/) مجمدان؛ لا تستبدلهما بإصدار جديد.
- Windows يتيح فحص JS وتحضير المصدر؛ native compilation يحتاج macOS/Xcode أو EAS.

الفحص: [release package](../../tests/apple-release-package.test.js)،
[build hygiene](../../tests/build-hygiene.test.js)،
[version consistency](../../tests/version-consistency.test.js)،
[native auth](../../tests/native-auth-flow.test.js).
الجهاز الحقيقي والنشر بوابتان مستقلتان في [[10-Open-Questions]].

[[systems/App-Boot]] | [[systems/Accounts-Sync]] |
[[systems/Community-Notifications]] | [[11-Organization-Plan]]

- [[bugs/LF-048-Test-Preparation-Isolation]]: اختبار إعدادات native ينفذ projection المحدود دون تجهيز المشروع أو توليد الكتالوج؛ [[sessions/2026-10-17-Test-Preparation-Isolation]]. فحص parity الفعلي باقٍ.

20 December 2026 · [[sessions/2026-12-20-Android-Community]] · Android community actions verified locally. Confirm live moderation with a dedicated test account.

20 December 2026 · [[sessions/2026-12-20-Android-Lint]] · Legacy round icon and launch resources cleaned up. Preserve Cordova config lookup when syncing.
