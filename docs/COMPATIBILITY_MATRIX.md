# مصفوفة التوافق — ARTISAN

تُبنى هذه المصفوفة من محرك كشف القدرات (`src/core/capabilities.js`). كل قدرة تُفحص عند التشغيل، ولا يُستنتج دعمها من رقم الإصدار وحده.

## الحالات المعتمدة

| الحالة | المعنى |
| --- | --- |
| FULLY SUPPORTED | كل ما تحتاجه الوحدة متاح |
| SUPPORTED WITH FALLBACK | الأجزاء الأساسية متاحة وبعض العمليات تعمل ببديل محلي |
| PARTIALLY SUPPORTED | بعض العمليات غير متاحة وتُعطَّل وحدها مع شرحها |
| NOT SUPPORTED | العملية غير ممكنة في هذه البيئة |
| NOT TESTED | لم يُتحقق منها على هذه البيئة |

## البيئة التي وُلّد فيها هذا الملف

| العنصر | القيمة |
| --- | --- |
| المضيف | node |
| الإصدار | — |
| UXP | — |
| داخل النطاق المُختبر | نعم |

## حالة الوحدات في هذه البيئة

| الوحدة | الحالة | ملاحظة |
| --- | --- | --- |
| الرئيسية | FULLY SUPPORTED | — |
| مكتبة الأصول | PARTIALLY SUPPORTED | يفقد: تخزين محلي دائم |
| استوديو الفرش | FULLY SUPPORTED | — |
| الأشكال والأنماط | FULLY SUPPORTED | — |
| الملمس والإضاءة | FULLY SUPPORTED | — |
| مختبر الألوان | SUPPORTED WITH FALLBACK | — |
| الظل والإضاءة | FULLY SUPPORTED | — |
| الخطوط والعربية | SUPPORTED WITH FALLBACK | — |
| الريتوش والبورتريه | SUPPORTED WITH FALLBACK | — |
| التكوين | FULLY SUPPORTED | — |
| الموك أب | FULLY SUPPORTED | — |
| المعالجة الدفعية | SUPPORTED WITH FALLBACK | — |
| التصدير | SUPPORTED WITH FALLBACK | — |
| المساعد | FULLY SUPPORTED | — |
| سير العمل | FULLY SUPPORTED | — |
| فحص الجودة | FULLY SUPPORTED | — |
| الإعدادات | SUPPORTED WITH FALLBACK | — |
| مكتب الموارد | SUPPORTED WITH FALLBACK | — |
| كلمات البحث | SUPPORTED WITH FALLBACK | — |
| تناغم الألوان | SUPPORTED WITH FALLBACK | — |
| استوديو الشبكات | SUPPORTED WITH FALLBACK | — |
| الاتجاهات | SUPPORTED WITH FALLBACK | — |
| التشغيل الدفعي | SUPPORTED WITH FALLBACK | — |
| عن المطوّر | FULLY SUPPORTED | — |
| المساعدة | SUPPORTED WITH FALLBACK | — |

## القدرات المكتشفة

| القدرة | متاحة |
| --- | --- |
| قراءة بكسلات الطبقة | نعم |
| كتابة بكسلات الطبقة | نعم |
| إنشاء طبقات | نعم |
| أوضاع الدمج والشفافية | نعم |
| طبقات نص | نعم |
| الأدلة والمساطر | نعم |
| قراءة التحديد | لا |
| batchPlay (تحكم وصفي) | لا |
| Imaging API | لا |
| حفظ المستند بصيغ فوتوشوب | لا |
| ترميز JPEG | لا |
| ترميز WebP | لا |
| نظام الملفات المحلي | نعم |
| تخزين محلي دائم | لا |
| رسم Canvas داخل الواجهة | لا |
| فحص الخطوط المثبّتة | لا |
| سجل التراجع | لا |

## نطاق فوتوشوب

| العنصر | القيمة |
| --- | --- |
| أدنى إصدار في manifest | 24.0.0 |
| النطاق المُختبر فعليًا | لم يُختبر داخل Photoshop في بيئة البناء — راجع COMPATIBILITY_MATRIX.md |

إصدارات فوتوشوب التي لم تُختبر تُعرَض بحالة NOT TESTED ولا تُعلَن متوافقة. لتوليد المصفوفة داخل فوتوشوب: الإعدادات ← التوافق ← «تصدير تقرير التوافق».
