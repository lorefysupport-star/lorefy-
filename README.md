<p align="center">
  <img src="launch/icons/icon-192.png" alt="" width="88" height="88">
</p>

# Lorefy | لورفاي

تطبيق عربي وإنجليزي لتنظيم قراءاتك، واكتشاف أعمال جديدة، ومشاركة مراجعاتك مع القرّاء. يجمع المانجا، المانهوا، المانهوا الصينية، الكوميكس، الروايات والكتب في مكتبة واحدة.

A bilingual reading companion for discovering works, tracking progress, reviewing titles, and sharing your reading profile.

## ما الموجود في التطبيق؟

- **استكشف ومكتبتي:** بحث وفلاتر حسب نوع العمل، حالات القراءة، وتتبع تقدّم الفصول والصفحات.
- **البروفايل والقوائم:** تخطيطات متعددة، رفوف وعروض للمفضلة، قوائم قابلة للتخصيص، وإطارات للصور.
- **المجتمع:** خط زمني للمراجعات والمنشورات، تفاعلات ومتابعات وصندوق إشعارات.
- **مشاركة كصورة:** ستة قوالب تصدّر PNG، بثلاثة مقاسات وخطوط عربية وإنجليزية.
- **الصور من الجهاز:** ضغط محلي قبل الرفع للأغلفة وصور البروفايل والشخصيات والمراجعات.

## تشغيل نسخة التطوير

المتطلبات: Node.js 22 أو أحدث. الواجهة HTML/CSS وReact، وتعمل داخل غلاف iOS مبني بـCapacitor وSwift. يستخدم التطبيق Supabase لتسجيل الدخول والمزامنة والوسائط، وEAS للبناء.

```sh
npm ci --ignore-scripts
node tools/lorefy-api-server.js 8795
```

[افتح معاينة الجوال محليًا](http://127.0.0.1:8795/phone-preview.html?preview=demo&demo=ready&route=profile&adaptive=1) لاستخدام بيانات تجريبية دون حساب إنتاجي. [افتح الواجهة مباشرة](http://127.0.0.1:8795/index.html?preview=demo&demo=ready).

## الاختبارات والذاكرة

```sh
npm test
npm run memory:check
npm run memory:audit
```

توجد اختبارات المتصفح في `qa/`. لتشغيلها ثبّت Playwright وChromium في بيئة الاختبار، أو اضبط `LOREFY_PLAYWRIGHT_MODULE` لمسار Playwright الموجود عندك. مثلًا: `node qa/image-upload-budget-browser.cjs`.

- [خريطة المصدر](PROJECT_MAP.md) و[تحميل الكتالوج](docs/CATALOG_LOADING.md)
- [ذاكرة Obsidian](project-memory/00-Home.md) و[سجل المزايا والتحقق](project-memory/14-Feature-Coverage.md)
- [نقطة حفظ المصدر والتنظيف، ٢ ديسمبر ٢٠٢٦](project-memory/sessions/2026-12-02-Source-Cleanup.md)

تُحدّث بصمات المصدر في الذاكرة بـ`npm run memory:refresh`. إعدادات Obsidian الشخصية، الملفات المرفقة المحلية والأسرار لا تدخل في المستودع أو التطبيق.

## المصدر والإصدارات

`modules/` و`styles/` ومجلدات `auth/` و`backend/` هي نقاط التنفيذ. تُحضّر نسختا الويب لـiOS من هذا المصدر. لتحضير iOS محليًا استخدم `npm run ios:sync` في بيئة البناء المناسبة.

رفع المصدر إلى GitHub لا يعني بناء نسخة iOS أو نشرها على TestFlight أو تعديل إنتاج Supabase. راجع [الفجوات المعروفة](docs/BUILD34_KNOWN_GAPS.md) و[مرجع Build 34](docs/BUILD34_READINESS.md) للتفريق بين تحقق المصدر وتحقق الأجهزة والخدمات.

ملفات التسليم التاريخية محفوظة في `handoff/` و`build34/` و`archives/`، ولا تُستخدم لتنفيذ التطبيق الحالي. للحصول على الأرشيفات الكاملة بعد الاستنساخ استخدم Git LFS. [نقطة حفظ ٤ نوفمبر السابقة](docs/SOURCE_CHECKPOINT_2026-11-04.md).
