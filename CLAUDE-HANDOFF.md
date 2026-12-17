# Lorefy 41 · تسليم التطوير إلى Claude

تاريخ الفحص 17 ديسمبر 2026. ابدأ بالفرع الخاص بالمنصة. خذ أحدث نسخة من GitHub، وتجاهل ملفات الرقع وحزم التسليم القديمة. آخر نقطة مشتركة بين الفرعين هي `70b7319c`.

| المنصة | فرع العمل | معرّف التطبيق | آخر نقطة فحص للمصدر والمواد |
| --- | --- | --- | --- |
| iPhone وiPad | [main](https://github.com/lorefysupport-star/lorefy-/tree/main) | `com.lorefy.app` | [334a795c](https://github.com/lorefysupport-star/lorefy-/commit/334a795c1f0c4062973291f6dd4fd575fea51ba6) |
| Android | [android/start](https://github.com/lorefysupport-star/lorefy-/tree/android/start) | `com.lorefy.reader` | [585dd89b](https://github.com/lorefysupport-star/lorefy-/commit/585dd89b2a4e6fc3141b4bef9191a658b6410011) |

## ابدأ هنا

1. اقرأ [تعليمات المشروع](AGENTS.md) و[خريطة المصدر](PROJECT_MAP.md)، ولأندرويد [تعليمات المالك](ANDROID-HANDOFF.md). تواصل بالعربي. استخدم مجلدًا مستقلاً لكل فرع. تحقّق من أي تعديلات محلية قبل تبديل الفرع أو مزامنة الملفات.
2. راجع الملفات التي تغيّرت منذ نقطة الفحص. لا تدمج الفرعين تلقائيًا ولا تنقل نسخ الويب المولّدة بينهما. في كل فرع إعدادات دخول وإصدار مختلفة. الأسماء المتشابهة للملفات لا تعني تطابق السلوك.
3. لا تطبّق أوامر إنتاج أو تغيّر إعدادات السحابة أو توقّع أو ترفع نسخة إلى المتاجر دون موافقة المالك. مفاتيح التوقيع وحسابات المراجعة تبقى خارج Git. اختبر ببيانات وهمية محليًا.

```sh
git status -sb
git fetch origin
git branch --show-current
git log -1 --oneline
git diff --stat origin/main...origin/android/start
npm ci --ignore-scripts --no-fund --no-audit
npm test
npm run memory:check
npm run memory:audit
```

استخدم Node.js 22 أو أحدث. تهيئة الويب تعيد توليد ملفات، لذلك شغّلها في نسخة نظيفة وافحص `git status -sb` بعدها. تثبيت Playwright اختياري لفحوص المتصفح فقط. استخدم محركي WebKit وChromium مع `playwright-core` 1.66.0 عبر `LOREFY_PLAYWRIGHT_MODULE` أو ثبّت Playwright في بيئة الاختبار.

عند تعديل المشروع احفظ تغييرات المصدر والدليل أولًا. بعدها شغّل `npm run memory:refresh` ثم `npm run memory:audit`، واحفظ التحديثات المولّدة داخل `project-memory/` في التزام منفصل. يتحقق الفهرس من آخر التزام غيّر ملفات خارج هذا المجلد.

## iOS · 1.0.0 (41)

أُعدّ المصدر بوضع الإنتاج وأزيل Premium. بقي الحبر والإعلانات بمكافأة. تشمل التغييرات تسجيل دخول الحسابات الموجودة، وحماية محاولات تبادل تفويض Apple، وتنبيه ما بعد الحذف، وإخفاء بيانات التحقق من سجلات الإعلانات. آخر أرشيف راجعناه سابقًا هو 40. لا يوجد هنا إثبات أن 41 موقّع أو جاهز للمتجر.

```sh
npm run ios:sync
node qa/mobile-signin-browser.cjs ios
npm run apple:audit:strict
```

- ابدأ بـ[نتائج فحص آبل](https://github.com/lorefysupport-star/lorefy-/blob/main/docs/APPLE_RELEASE_CHECKS.md) و[إجراءات المالك](https://github.com/lorefysupport-star/lorefy-/blob/main/docs/RELEASE_OWNER_ACTIONS.md). في 16 ديسمبر أعاد تبادل التفويض في مومباي 503. يتحقق المسؤول من إعدادات Sign in with Apple الأربعة عبر قناة آمنة. اختبر التبادل والإبطال والحذف بحساب قابل للحذف على جهاز موقّع بعد الإذن.
- خرج الفحص الصارم بـ11 بندًا مفتوحًا. راجع أيضًا [حقوق الكتالوج](https://github.com/lorefysupport-star/lorefy-/blob/main/docs/CONTENT_RIGHTS_AUDIT.md) و[الخصوصية](https://github.com/lorefysupport-star/lorefy-/blob/main/docs/APP_PRIVACY_ANSWERS.md) وروابط السياسات الحية، وإعلانات المكافآت ومراجعة المجتمع وحساب المراجع. لا تغيّر علامات التحقق لتجاوز الفحص.
- [نصوص المتجر](https://github.com/lorefysupport-star/lorefy-/blob/main/docs/app-store-metadata.md) و[18 لقطة مرشحة](https://github.com/lorefysupport-star/lorefy-/tree/main/docs/store-assets/ios) و[ملفات الهوية الأصلية](https://github.com/lorefysupport-star/lorefy-/tree/main/design-source/brand). افحص الحقوق واللقطات مقابل المرشح الموقّع قبل استخدامها. أدوات تجهيز الأدلة والمساعدة متاحة في `tools/apple-evidence.py` و`tools/apple-support-site.py`.

## Android · 1.0.0 (41)

مسار Google Play المغلق للمختبرين. راجع الحالة الفعلية في Play Console قبل الإبلاغ عن التوزيع أو عدد المنضمين. [صفحة الانضمام](https://lorefy-beta.m-a-f-sh10.chatgpt.site/) تعرض 20 دولة و15 مقعدًا مشتركًا. عضوية المجموعة وحدها لا تثبت التثبيت أو مدة الاختبار.

- افتح [تعليمات Google Play](https://github.com/lorefysupport-star/lorefy-/blob/android/start/docs/ANDROID-PLAY-CLOSED-TEST.md) و[نصوص المتجر وصوره](https://github.com/lorefysupport-star/lorefy-/tree/android/start/docs/store-assets/android) و[نسخة صفحة البيتا](https://github.com/lorefysupport-star/lorefy-/tree/android/start/docs/store-assets/beta-page). تشغيل الموقع وتحديثه منفصلان عن رفع Git.
- استخدم JDK 21 وAndroid SDK 36. النسخة المحلية Debug لا تحدّث نسخة Play الموقّعة. لا تحذف بيانات تطبيق مستخدم لتجاوز اختلاف التوقيع.
- حافظ على `com.lorefy.app://auth/callback` لدخول Google. يضبط `tools/align-android-app-id.mjs` معرّف التطبيق ورقم البناء في ملفات أندرويد عند النسخ. ظهور 40 في إعدادات iOS داخل فرع أندرويد متوقع. تحقق من 41 داخل حزمة أندرويد.
- اختبر تحديث Play على جهاز حقيقي، ثم الدخول وإعادة الفتح والمزامنة ومشاركة صورة وإلغاء المشاركة وفتح عمل مكتمل. سجّل التحذيرات المتبقية في تقرير Android Lint.

```sh
npm run android:sync
node qa/mobile-signin-browser.cjs android
cd android
./gradlew :app:assembleDebug :app:testDebugUnitTest :app:lintDebug
```

على Windows استخدم `.\gradlew.bat` بدل `gradlew`.

## البيانات المشتركة وحدود الفحص

كلا الفرعين يستهدف مومباي. [قيد إنشاء المستخدم](supabase/migrations/20261215050049_lorefy_restrict_public_signups_to_oauth.sql) مشترك. يحتفظ مسار البريد بدخول الحسابات القائمة فقط. يجب أن يبقى ربط Before User Created فعالًا في Auth. تحقّق من حالة الترحيل قبل أي نشر، فتعريف الدالة في Git لا يفعّل الربط. اختبرنا الصلاحيات والمزوّدات بقاعدة محلية مؤقتة في [اختبار القيد](tests/auth-registration-hook.test.js).

بعد إضافة اختبار اختلاف نهايات الأسطر، اجتاز iOS جميع الاختبارات البالغ عددها 3958، واجتاز Android جميع الاختبارات البالغ عددها 3959. اختبرنا ظهور المزوّدات والإلغاء وإعادة المحاولة وفتح نموذج البريد بالعربية والإنجليزية بمحاكاة واجهات النظام. تحقّقنا من نسخ الويب بعد مزامنة نظيفة، ومن تطابق 1067 ملف واجهة داخل APK. نجح بناء Android Debug وفحصه مع صفر أخطاء و22 تحذيرًا تتعلق بالأيقونات والموارد والتوافق. لم نجرِ دخولًا حيًا أو اختبار أجهزة موقّعة أو نشرًا ضمن هذا التسليم.
