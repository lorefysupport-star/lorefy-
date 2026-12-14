# Lorefy: خريطة ملف التطبيق

هذا جذر التطبيق الحالي، لا مجلد prototype قديم. التنظيم هنا يحدد ملكية
الملفات دون نقل الكود أو حذف أغلفة أو بيانات أو تغيير مفاتيح الحفظ.

| المكان | وظيفته | قاعدة التعديل |
| --- | --- | --- |
| `index.html`، `sw.js` | الدخول وترتيب التحميل والكاش | راجع اتساق الأصول واللغة قبل تغيير الترتيب |
| `uploads/files/lorefy-app.js` | التطبيق الرئيسي وواجهات React القائمة | تعديل محدد؛ ليس ملف `lorefy-v2.js` |
| `modules/`، `styles/` | الميزات والعقود والمظهر | المصدر الأساسي، مع اختبار الميزة المتأثرة |
| `auth/`، `backend/`، `monitoring/` | الحسابات والحفظ والاتصال والتشخيص | الملكية والاستجابات المتأخرة وحجب البيانات الحساسة |
| `uploads/`، `output/api-catalog/`، `launch/`، `design-source/` | الكتالوجات والوسائط والأصول | ليست ملفات زائدة؛ لا حذف أو import شامل للتنظيف |
| `ios/` | الغلاف الأصلي؛ وبعضه مشتق من أدوات التحضير | لا بناء أو توقيع أو تثبيت ضمن النطاق الحالي |
| `ios-web/`، `ios/App/App/public/` | نسخ runtime مشتقة | لا تصلح هنا وحدها؛ المصدر أولًا ثم نسخ المتأثر عند الحاجة |
| `supabase/` | عقود SQL ووظائف الخادم واختباراتها | الملف لا يثبت النشر؛ لا migrations تلقائية |
| `tools/`، `tests/`، `qa/`، `docs/` | أدوات التطوير والاختبارات والأدلة | بعض الأدوات تعدل بيانات؛ لا تشغّلها جماعيًا |
| `project-memory/` | خزنة Obsidian وسياق التطوير | معرفة محلية خارج تطبيق المستخدم وحزم الرفع |
| `build34/`، `archives/`، `handoff/` | نسخ مجمدة وأدلة تسليم | احفظها، ولا تعاملها كمصدر تغيير يومي |

## مسار المطور

1. [الرواية الكاملة](project-memory/13-Project-Story.md).
2. [مصفوفة الميزات](project-memory/14-Feature-Coverage.md) ثم ملاحظة النظام والمصدر.
3. [عقود البيانات](project-memory/09-Data-Contracts.md) و[لوحة الإصلاح](project-memory/12-Device-Repairs.md).
4. اختبار سبب المشكلة، إصلاح محدود، ثم التحقق وتحديث المعرفة.

```text
npm run memory:context -- كلمات المهمة
npm run memory:search -- الميزة
npm test
npm run memory:refresh
npm run memory:audit
```

الاختبارات ليست إصدارًا. لا تشغّل `ios:sync` أو أدوات إعداد xtool أو أوامر
EAS بسبب قراءة هذه الخريطة. التوجيه الحالي: تطوير المصدر فقط، دون build
جديد أو رفع إلى Apple. [اتفاق العمل](AGENTS.md) يحفظ بقية الحدود.

## تخصيص الواجهة

| المهمة | المصدر | اختبار مرتبط |
| --- | --- | --- |
| ضبط الخطوط وأوزان النصوص | [نظام التصميم](styles/lorefy-design-system.css) و[ملفات الخطوط](assets/ui-fonts/) | [الخطوط](tests/reading-typography.test.js) |
| تعديل تخطيطات الحساب والزائر | [الخيارات](modules/lorefy-profile-layout.js) و[التنسيق](styles/lorefy-portrait.css) | [التخطيطات](tests/profile-layout.test.js) |
| إدارة المتجر ومحفظة الحبر | [المتجر](modules/lorefy-profile-shop.js) و[التحديات](modules/lorefy-reader-layout.js) | [المحفظة](tests/ink-wallet.test.js) |
| إطارات الملخّص وتصدير الصور | [المحرر](modules/lorefy-share-composer.js) و[الإطارات](modules/lorefy-share-frames.js) | [مصفوفة التصاميم](qa/share-print-matrix-browser.cjs) |
| مشاركة المجلدات ومسودات الصور | [المجلدات](modules/lorefy-profile-sections.js) و[المجتمع](modules/lorefy-community.js) | [المشاركة والنشر التجريبي](qa/share-community-browser.cjs) |
| استعادة الجلسة وتحديث الإشعارات | [بدء التشغيل](index.html) و[الإشعارات](backend/lorefy-native-runtime.js) | [الجلسة](tests/bootstrap-auth-safety.test.js) و[صندوق الإشعارات](tests/notification-delivery-runtime.test.js) |

عند تعديل أصل مخزّن مؤقتًا، طابق إصدار الرابط في `index.html` و`sw.js` قبل مزامنة نسختي iOS.

## خريطة الكتالوج الخفيفة

- `uploads/lorefy-catalog-summary.js`: أنواع الأجزاء وأحجامها وخطة البداية فقط.
- `modules/lorefy-catalog-map-loader.js`: جلب فهرس المعرّفات مرة مشتركة، بمهلة وإعادة محاولة.
- `modules/lorefy-catalog-loader.js`: طلب الأجزاء والبحث والتفاصيل؛ يبقي ملخص البداية صالحًا بعد اكتمال الفهرس.
- `tools/catalog-summary.cjs`: اشتقاق الملخص من الفهرس الحالي دون إعادة توليد بيانات الأعمال؛ يستعمله مولّد الخريطة القائم.

روابط العمل المباشرة تختار جزأها قبل العرض كما كانت، وخريطة المعرّفات
الكاملة تبقى ضمن كاش العمل دون اتصال. تقرير القياس وحدود التنظيف في
[جولة التنظيف](docs/RUNTIME_CLEANUP_2026-10-18.md).
