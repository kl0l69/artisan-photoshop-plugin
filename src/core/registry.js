/* ARTISAN — feature registry.
   Every visible control is registered here with its real status and a line that
   says how to verify it. The feature matrix in docs/ is generated from this
   table, so the documentation cannot drift away from the code. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else { root.ARTISAN = root.ARTISAN || {}; root.ARTISAN.registry = factory(); }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  var STATUS = ["implemented", "tested", "partial", "blocked", "planned"];

  var F = [
    /* dashboard */
    { id: "dash.snapshot", module: "dashboard", ar: "لقطة المستند الحالي", status: "implemented", test: "افتح مستندًا: يظهر الاسم والمقاس والدقة وعدد الطبقات." },
    { id: "dash.quick", module: "dashboard", ar: "إجراءات سريعة", status: "implemented", test: "اضغط أي إجراء سريع فيفتح الوحدة المطلوبة مباشرة." },
    { id: "dash.recent", module: "dashboard", ar: "آخر المشاريع", status: "implemented", test: "ولّد أصلًا ثم عُد للرئيسية: يظهر في «آخر المشاريع»." },
    { id: "dash.hints", module: "dashboard", ar: "تلميحات سياقية", status: "implemented", test: "افتح مستندًا بدقة منخفضة: يظهر تلميح الدقة." },
    /* asset library */
    { id: "assets.clouds", module: "assets", ar: "مكتبة السحاب والنجوم والخطوط", status: "implemented", test: "ولّد سحابة ونجومًا وخطًا: كل أصل يظهر كصورة مصغّرة حقيقية." },
    { id: "assets.import", module: "assets", ar: "استيراد أصول (SVG/PNG/PSD)", status: "partial", test: "استورد PNG أو SVG فيظهر في المكتبة ويُحفظ محليًا. استيراد PSD يُحفظ كمرجع ولا يُفكَّك تلقائيًا." },
    { id: "assets.tags", module: "assets", ar: "الوسوم والمفضلة والبحث", status: "implemented", test: "أضف وسمًا ونجمة ثم ابحث بالاسم أو الوسم." },
    { id: "assets.place", module: "assets", ar: "إدراج أصل في المستند", status: "implemented", test: "اضغط «إدراج» فيُضاف كطبقة ذكية/طبقة بكسل في المستند المفتوح." },
    /* brush */
    { id: "brush.preview", module: "brush", ar: "معاينة الفرشاة الحية", status: "implemented", test: "حرّك أي منزلق: تتغير المعاينة فورًا." },
    { id: "brush.dynamics", module: "brush", ar: "ديناميكية الحجم والتدفق والتناثر", status: "implemented", test: "زد التناثر إلى 100%: تظهر حبيبات متفرقة حول المسار." },
    { id: "brush.stamp", module: "brush", ar: "تصدير الفرشاة كصورة PNG/ABR", status: "partial", test: "صدّر PNG (يعمل دائمًا). ملف ABR غير مدعوم بواجهة UXP فتُصدَّر الفرشاة كصورة وقناع." },
    { id: "brush.paint", module: "brush", ar: "الرسم داخل المستند", status: "implemented", test: "«ارسم عيّنة» يرسم خطًا فعليًا في الطبقة النشطة داخل executeAsModal." },
    /* shapes */
    { id: "shapes.vector", module: "shapes", ar: "مولّد أشكال متجهة", status: "tested", test: "غيّر عدد الأضلاع أو الدوران: تتغير المعاينة والمسار المصدَّر." },
    { id: "shapes.pattern", module: "shapes", ar: "مولّد أنماط (9 أنواع)", status: "tested", test: "اختر كل نوع: تسعة أنماط تُرسم فعليًا وقابلة للتصدير كـ PNG متكرر." },
    { id: "shapes.svg", module: "shapes", ar: "تصدير SVG", status: "tested", test: "صدّر SVG وافتحه في المتصفح: يظهر الشكل بحدوده الصحيحة." },
    /* textures */
    { id: "tex.overlays", module: "textures", ar: "18 ملمسًا إجرائيًا", status: "tested", test: "اختر أي ملمس: يُولَّد محليًا ويُطبَّق كطبقة علوية." },
    { id: "tex.blend", module: "textures", ar: "أوضاع الدمج والشفافية", status: "implemented", test: "غيّر وضع الدمج فيتغير في الطبقة المُنشأة فعليًا." },
    { id: "tex.chromatic", module: "textures", ar: "الانحراف اللوني والجليتش", status: "tested", test: "طبّق الانحراف على الطبقة: تنفصل القنوات الحمراء والزرقاء." },
    /* color */
    { id: "color.looks", module: "color", ar: "22 لوك لوني", status: "tested", test: "طبّق أي لوك: تُعاد كتابة بكسلات الطبقة النشطة عبر LUT." },
    { id: "color.controls", module: "color", ar: "التحكم اليدوي الكامل", status: "tested", test: "حرّك التعريض/التباين/الإضاءة: يتغير LUT فورًا وتظهر النتيجة." },
    { id: "color.beforeafter", module: "color", ar: "قبل/بعد مع شدة التطبيق", status: "implemented", test: "اسحب شدة اللوك من 0 إلى 100: تنتقل الصورة بين الأصل والنتيجة." },
    { id: "color.harmony", module: "color", ar: "تناسق الألوان", status: "tested", test: "اختر لونًا أساسيًا: تُولَّد الألوان المكمّلة والمتشابهة بأكواد HEX." },
    { id: "color.match", module: "color", ar: "مطابقة لون صورة أخرى", status: "tested", test: "أعطِ صورة مرجعية: يُحسب متوسط الإضاءة واللون ويُطبَّق تحويل." },
    { id: "color.wcag", module: "color", ar: "تحليل تباين WCAG", status: "tested", test: "لونان متشابهان: النسبة أقل من 4.5 وتظهر النتيجة Fail." },
    { id: "color.vss", module: "color", ar: "مؤشر الفصل البصري (ليس معيار WCAG)", status: "tested", test: "المؤشر رقم من 0 إلى 100 مع توضيح صريح أنه ليس معيارًا رسميًا." },
    /* shadows */
    { id: "sh.dynamic", module: "shadows", ar: "ظل متحرك/حاد/طويل/داخلي", status: "tested", test: "كل نوع يُنتج صورة مختلفة تُطبَّق كطبقة مستقلة." },
    { id: "sh.cast", module: "shadows", ar: "ظل مسقوط بمنظور", status: "implemented", test: "زد المسافة والمنظور: يمتد الظل على الأرضية." },
    { id: "sh.glow", module: "shadows", ar: "توهج وضوء حافة", status: "tested", test: "اتجاه 135° يضع الضوء على الحافة المقابلة." },
    /* typography */
    { id: "type.rtl", module: "typography", ar: "دعم RTL والتشكيل العربي", status: "tested", test: "اكتب نصًا عربيًا: يُعرض من اليمين ومتصل الحروف." },
    { id: "type.kashida", module: "typography", ar: "الكشيدة الذكية واليدوية", status: "tested", test: "فعّل التسوية: تُضاف كشيدات U+0640 حتى تصل السطر للعرض المطلوب." },
    { id: "type.fonts", module: "typography", ar: "متصفح الخطوط المتاحة", status: "tested", test: "تظهر حالة كل خط: مثبّت أو غير مثبّت، دون تحميل أي خط من الشبكة." },
    { id: "type.pairing", module: "typography", ar: "اقتراح أزواج خطوط", status: "implemented", test: "اختر زوجًا: يُطبَّق على معاينة النص." },
    { id: "type.effects", module: "typography", ar: "تأثيرات نصية", status: "implemented", test: "اختر «نيون»: يظهر التوهج في المعاينة ويُطبَّق كنمط طبقة." },
    { id: "type.write", module: "typography", ar: "كتابة النص في المستند", status: "tested", test: "«اكتب في المستند» ينشئ طبقة نص فعلية بنفس النص والخط." },
    /* retouch */
    { id: "ret.smooth", module: "retouch", ar: "تنعيم البشرة", status: "implemented", test: "طبّق التنعيم: يقل التفصيل الدقيق وتبقى الحواف." },
    { id: "ret.dodge", module: "retouch", ar: "تفتيح/تغميق انتقائي", status: "implemented", test: "غيّر الشدة والاتجاه: تختلف الإضاءة على الوجه." },
    { id: "ret.teeth", module: "retouch", ar: "تبييض الأسنان والعيون", status: "implemented", test: "يعمل على التحديد النشط فقط، ويحذر إن لم يوجد تحديد." },
    { id: "ret.auto", module: "retouch", ar: "تصحيح تلقائي للبورتريه", status: "partial", test: "يجمع التنعيم والتباين في خطوة واحدة. كشف الوجه نفسه يحتاج واجهة غير متاحة، لذلك يعمل على التحديد." },
    /* composition */
    { id: "comp.guides", module: "composition", ar: "شبكات وأثلاث ونسبة ذهبية", status: "implemented", test: "كل دليل يُرسم كطبقة خطوط فوق التصميم." },
    { id: "comp.safe", module: "composition", ar: "مناطق آمنة للطباعة", status: "implemented", test: "أدخل الهوامش فتظهر المنطقة الآمنة." },
    { id: "comp.balance", module: "composition", ar: "تحليل التوازن البصري", status: "implemented", test: "صورة غير متوازنة: يعطي انحيازًا واضحًا لجهة واحدة." },
    /* mockups */
    { id: "mock.device", module: "mockups", ar: "موك أب أجهزة", status: "implemented", test: "اختر جهازًا: يُبنى الإطار ويُوضع التصميم داخله بمقاس صحيح." },
    { id: "mock.print", module: "mockups", ar: "موك أب مطبوعات", status: "implemented", test: "بطاقة/بروشور مع ظل وتحويل منظوري." },
    { id: "mock.scene", module: "mockups", ar: "خلفيات مشاهد", status: "implemented", test: "خلفية استوديو متدرجة تُبنى محليًا." },
    /* batch */
    { id: "batch.queue", module: "batch", ar: "طابور معالجة مع إيقاف/استئناف/إلغاء", status: "tested", test: "أضف مهام ثم أوقف الطابور: يتوقف عند المهمة الحالية ويستأنف من نفس النقطة." },
    { id: "batch.collision", module: "batch", ar: "سياسة أسماء متعارضة", status: "tested", test: "ملفان بنفس الاسم: تُطبَّق سياسة التخطي/الاستبدال/إعادة التسمية." },
    { id: "batch.stress", module: "batch", ar: "اختبار ضغط 100/500/1000", status: "tested", test: "شغّل الاختبار: يمر على العدد المطلوب بمحرك محلي ويطبع الزمن والذاكرة." },
    { id: "batch.presets", module: "batch", ar: "إعدادات دفعات محفوظة", status: "implemented", test: "احفظ إعداد دفعة ثم استدعيه لاحقًا." },
    /* export */
    { id: "exp.presets", module: "export", ar: "إعدادات المنصات", status: "tested", test: "كل منصة (إنستجرام، ويب، طباعة…) تعطي مقاسًا ودقة محددة." },
    { id: "exp.formats", module: "export", ar: "تصدير PNG/JPG/WebP/SVG", status: "partial", test: "PNG وJPG يعملان عبر فوتوشوب. WebP متاح فقط إذا دعمه إصدار فوتوشوب؛ SVG يُصدَّر للأشكال المتجهة المولّدة." },
    { id: "exp.naming", module: "export", ar: "تسمية تلقائية منظمة", status: "tested", test: "اختر نمط التسمية: {name}-{w}x{h}-{date}." },
    /* assistant */
    { id: "asst.parse", module: "assistant", ar: "تحويل الأمر النصي إلى خطة", status: "tested", test: "اكتب «ظل ناعم وقاعدة ذهبية»: تظهر خطوات قابلة للتنفيذ." },
    { id: "asst.approve", module: "assistant", ar: "معاينة ثم موافقة قبل التنفيذ", status: "tested", test: "لا يُنفَّذ أي شيء قبل الضغط على «موافقة وتنفيذ»." },
    { id: "asst.local", module: "assistant", ar: "مساعد محلي بدون أي نموذج خارجي", status: "implemented", test: "يعمل بلا شبكة: قواعد محلية فقط، ولا يُرسل النص خارج الجهاز." },
    /* workflow */
    { id: "wf.steps", module: "workflow", ar: "بناء سلسلة خطوات", status: "tested", test: "أضف خطوتين ورتّبهما ثم شغّل: تُنفَّذ بالترتيب." },
    { id: "wf.save", module: "workflow", ar: "حفظ وتصدير سير العمل", status: "tested", test: "صدّر JSON وأعد استيراده فيعود كما كان." },
    /* qc */
    { id: "qc.checks", module: "qc", ar: "فحوصات الجودة", status: "tested", test: "تشغيل الفحص يعطي قائمة بنتائج pass/warn/fail مع سبب." },
    { id: "qc.contrast", module: "qc", ar: "تباين النص", status: "tested", test: "نص رمادي على خلفية داكنة يظهر كتحذير." },
    { id: "qc.report", module: "qc", ar: "تقرير قابل للتصدير", status: "tested", test: "«تصدير التقرير» يعطي ملف JSON كامل بالنتائج." },
    /* settings */
    { id: "set.storage", module: "settings", ar: "إدارة الأصول والإعدادات", status: "tested", test: "صدّر نسخة احتياطية ثم استعدها." },
    { id: "set.migrate", module: "settings", ar: "ترقية الإصدارات", status: "tested", test: "ملف إعدادات بإصدار قديم يُرقّى تلقائيًا." },
    { id: "set.lang", module: "settings", ar: "تبديل العربية/الإنجليزية", status: "tested", test: "تغيير اللغة يغيّر اتجاه الواجهة والنصوص فورًا." },
    { id: "set.offline", module: "settings", ar: "تأكيد العمل بلا شبكة", status: "tested", test: "لا يوجد أي طلب شبكة في الشيفرة، والإضافة تعمل مع قطع الاتصال." },
    /* platform limits, stated honestly */
    { id: "lim.abr", module: "limits", ar: "إنشاء ملفات .ABR", status: "blocked", test: "واجهة UXP لا توفّر كتابة فرش أصلية؛ تُصدَّر الفرشاة كصورة." },
    { id: "lim.face", module: "limits", ar: "كشف الوجه بالذكاء الاصطناعي", status: "blocked", test: "يحتاج نموذجًا خارجيًا/شبكة، وهو ممنوع بقاعدة العمل بلا إنترنت." },
    { id: "lim.cloud", module: "limits", ar: "مكتبة أصول سحابية", status: "blocked", test: "ممنوع صراحة: لا اتصال شبكي. المكتبة محلية بالكامل." },
    { id: "lim.psd", module: "limits", ar: "فكّ ملفات PSD مستوردة", status: "partial", test: "يُستورد PSD كأصل مرجعي مع معاينة؛ تفكيك الطبقات يحتاج فتحه في فوتوشوب." },
    /* resources desk */
    { id: "res.directory", module: "resources", ar: "دليل موارد مختار (30 موقعًا)", status: "implemented", test: "افتح مكتب الموارد: تظهر 30 بطاقة موزعة على موك أب وإلهام ولون وشبكات." },
    { id: "res.mine", module: "resources", ar: "إضافة روابط المستخدم وتعديلها", status: "implemented", test: "أضف رابطًا بفئة ووصف ثم احفظ: يظهر تحت «مواردي» ويُحفظ محليًا." },
    { id: "res.notes", module: "resources", ar: "الملاحظات والمفضلة والوسوم", status: "implemented", test: "أضف ملاحظة ونجمة لبطاقة ثم أعد فتح الوحدة: تبقى محفوظة." },
    { id: "res.export", module: "resources", ar: "تصدير واستيراد الموارد", status: "implemented", test: "صدّر ملف JSON ثم استورده: تُضاف الموارد الجديدة دون تكرار." },
    { id: "res.offline", module: "resources", ar: "لا تنزيل ولا اتصال تلقائي", status: "implemented", test: "الوحدة لا تفتح أي رابط إلا بضغط المستخدم، ولا تجلب بيانات شبكية." },
    /* keyword library */
    { id: "kw.library", module: "keywords", ar: "300 عبارة بحث في 15 مجالًا", status: "tested", test: "اختر أي مجال: يظهر عدد عباراته الصحيح (20 لكل مجال)." },
    { id: "kw.copy", module: "keywords", ar: "نسخ العبارة بضغطة", status: "implemented", test: "اضغط «نسخ»: تُنسخ العبارة وتظهر علامة النسخ على السطر." },
    { id: "kw.open", module: "keywords", ar: "فتح البحث في منصة أصول", status: "implemented", test: "اختر Behance واضغط «بحث»: يفتح المتصفح بنتيجة العبارة." },
    { id: "kw.custom", module: "keywords", ar: "عبارات خاصة ومفضلة", status: "implemented", test: "أضف عبارة خاصة ثم أعد الفتح: تبقى محفوظة مع المفضلة." },
    /* harmony */
    { id: "harm.palette", module: "harmony", ar: "توليد لوحة بسبعة أنماط تناغم", status: "tested", test: "بدّل النمط بين متكامل ومتشابه وثلاثي: تتغير درجات اللون فعليًا." },
    { id: "harm.mood", module: "harmony", ar: "سبع حالات مزاجية", status: "implemented", test: "بدّل المزاج بين فاخر وحيوي: يتغير التشبع والسطوع في اللوحة." },
    { id: "harm.locks", module: "harmony", ar: "قفل الألوان أثناء التوليد", status: "implemented", test: "اقفل لونًا ثم أعد التوليد: يبقى اللون المقفل ثابتًا." },
    { id: "harm.contrast", module: "harmony", ar: "تباين محسوب مع تصنيف AA/AAA", status: "implemented", test: "تظهر نسبة رقمية لكل زوج مع تصنيفه، محسوبة بقانون WCAG." },
    { id: "harm.scales", module: "harmony", ar: "تدرجات tint/shade/tone", status: "implemented", test: "كل صف يعرض تسع درجات مشتقة من اللون الأساسي، والنقر ينسخ الكود." },
    /* grid */
    { id: "grid.systems", module: "grid", ar: "14 نظام شبكة", status: "tested", test: "بدّل النظام بين الأثلاث والحلزون والأعمدة والأيزومترية: تتغير الخطوط." },
    { id: "grid.preview", module: "grid", ar: "معاينة من نفس أرقام التصدير", status: "implemented", test: "المعاينة ترسم نفس المصفوفة التي يصدّرها الملف؛ عدد الخطوط في الجدول يطابقها." },
    { id: "grid.guides", module: "grid", ar: "تصدير الأدلة والمواصفات", status: "implemented", test: "«نسخ الأدلة» ينسخ قائمة المواضع، و«تصدير JSON» يحفظ المواصفات." },
    /* themes */
    { id: "themes.presets", module: "themes", ar: "12 اتجاهًا تصميميًا", status: "implemented", test: "تظهر 12 بطاقة، ولكل واحدة وصف ومواصفات واستخدامات." },
    { id: "themes.apply", module: "themes", ar: "تطبيق الاتجاه على الواجهة", status: "implemented", test: "اضغط «تطبيق»: يتغير ثيم الواجهة ولون التمييز فورًا." },
    { id: "themes.derive", module: "themes", ar: "اشتقاق اتجاه من لون", status: "implemented", test: "أدخل لونًا واختر مزاجًا: يُشتق اتجاه جديد بثيم يتبع سطوع اللون." },
    /* bulk */
    { id: "bulk.csv", module: "bulk", ar: "استيراد CSV وقراءة رؤوس الأعمدة", status: "tested", test: "استورد ملف CSV: يظهر عدد الصفوف والأعمدة، وتُقرأ القيم بين علامات التنصيص." },
    { id: "bulk.validate", module: "bulk", ar: "التحقق من الحقول والمكرر", status: "implemented", test: "اترك name فارغًا أو كرّر id: يظهر سبب الرفض لكل سجل." },
    { id: "bulk.names", module: "bulk", ar: "تسمية ملفات من قالب", status: "implemented", test: "غيّر النمط إلى {name}-{id}: تتغير أسماء الملفات في المعاينة." },
    { id: "bulk.run", module: "bulk", ar: "تنفيذ الدفعة وتقرير مكتوب", status: "implemented", test: "شغّل الدفعة: تُحفظ صور PNG لكل سجل مع تقرير نصي بالنجاح والفشل." },
    /* developer + help */
    { id: "dev.profile", module: "developer", ar: "بيانات المطوّر وروابطه", status: "implemented", test: "تظهر الصفحة الاسم والدور وGitHub، وفتح الرابط يعمل عبر المتصفح." },
    { id: "dev.logo", module: "developer", ar: "شعار الأفعى للمطوّر", status: "implemented", test: "يظهر شعار الأفعى المتجه في بطاقة المطوّر بحدّة على أي مقاس." },
    { id: "help.faq", module: "help", ar: "أسئلة شائعة تصف السلوك الفعلي", status: "implemented", test: "افتح أي سؤال: ينكشف جوابه، والجواب يطابق سلوك الإضافة." },
    { id: "help.feedback", module: "help", ar: "نموذج ملاحظة ينسخ نفسه", status: "implemented", test: "اكتب ملاحظة واضغط «جهّز الملاحظة»: يظهر نص جاهز ويُنسخ." }
  ];

  function all() { return F.slice(); }
  function byModule(m) { return F.filter(function (f) { return f.module === m; }); }
  function get(id) { return F.filter(function (f) { return f.id === id; })[0] || null; }
  function counts() {
    var c = {}; STATUS.forEach(function (s) { c[s] = 0; });
    F.forEach(function (f) { c[f.status] = (c[f.status] || 0) + 1; });
    return c;
  }
  function matrixMarkdown(lang) {
    var head = lang === "en"
      ? "| Feature | Status | How to test |\n| --- | --- | --- |"
      : "| الميزة | الحالة | طريقة الاختبار |\n| --- | --- | --- |";
    var label = {
      implemented: "Implemented", tested: "Implemented & Tested", partial: "Partially Implemented",
      blocked: "Blocked by Photoshop-UXP API", planned: "Planned"
    };
    return head + "\n" + F.map(function (f) {
      return "| " + f.ar + " (`" + f.id + "`) | " + (label[f.status] || f.status) + " | " + f.test + " |";
    }).join("\n");
  }

  return { STATUS: STATUS, all: all, byModule: byModule, get: get, counts: counts, matrixMarkdown: matrixMarkdown };
});
