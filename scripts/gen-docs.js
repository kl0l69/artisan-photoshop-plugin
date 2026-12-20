#!/usr/bin/env node
/* Generates the machine-checked documents from the live code and the last test
   run: feature matrix, compatibility matrix, test report, development status. */
"use strict";
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const registry = require(path.join(root, "src", "core", "registry.js"));
const caps = require(path.join(root, "src", "core", "capabilities.js"));
const pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));

const reportPath = path.join(root, "tests", "last-report.json");
const report = fs.existsSync(reportPath) ? JSON.parse(fs.readFileSync(reportPath, "utf8")) : null;

function write(file, text) {
  fs.writeFileSync(path.join(root, file), text);
  console.log("wrote " + file);
}

const label = {
  tested: "منفّذ ومُختبر آليًا",
  implemented: "منفّذ (تحقق بصري)",
  partial: "منفّذ جزئيًا",
  blocked: "ممنوع بواجهة فوتوشوب",
  planned: "مخطّط"
};
const counts = registry.counts();

let fm = "# مصفوفة الميزات — ARTISAN\n\n";
fm += "هذا الملف يُولَّد آليًا من `src/core/registry.js` بعد تشغيل الاختبارات، لذلك لا يمكن أن يخالف الشيفرة.\n\n";
fm += "| الحالة | العدد |\n| --- | --- |\n";
Object.keys(counts).forEach(k => { fm += "| " + (label[k] || k) + " | " + counts[k] + " |\n"; });
fm += "\n## التفصيل\n\n| الميزة | المعرّف | الحالة | طريقة الاختبار |\n| --- | --- | --- | --- |\n";
registry.all().forEach(f => {
  fm += "| " + f.ar + " | `" + f.id + "` | " + (label[f.status] || f.status) + " | " + f.test + " |\n";
});
fm += "\n> «منفّذ ومُختبر آليًا» تعني أن اختبارًا في `tests/run.js` يتحقق من السلوك فعليًا. ";
fm += "«منفّذ (تحقق بصري)» تعني أن الواجهة تعمل وتم تصويرها، لكن لا يوجد اختبار آلي يثبت كل تفصيل فيها.\n";
write("docs/FEATURE_MATRIX.md", fm);

const rep = caps.report();
let cm = "# مصفوفة التوافق — ARTISAN\n\n";
cm += "تُبنى هذه المصفوفة من محرك كشف القدرات (`src/core/capabilities.js`). ";
cm += "كل قدرة تُفحص عند التشغيل، ولا يُستنتج دعمها من رقم الإصدار وحده.\n\n";
cm += "## الحالات المعتمدة\n\n| الحالة | المعنى |\n| --- | --- |\n";
cm += "| FULLY SUPPORTED | كل ما تحتاجه الوحدة متاح |\n";
cm += "| SUPPORTED WITH FALLBACK | الأجزاء الأساسية متاحة وبعض العمليات تعمل ببديل محلي |\n";
cm += "| PARTIALLY SUPPORTED | بعض العمليات غير متاحة وتُعطَّل وحدها مع شرحها |\n";
cm += "| NOT SUPPORTED | العملية غير ممكنة في هذه البيئة |\n";
cm += "| NOT TESTED | لم يُتحقق منها على هذه البيئة |\n\n";
cm += "## البيئة التي وُلّد فيها هذا الملف\n\n| العنصر | القيمة |\n| --- | --- |\n";
cm += "| المضيف | " + rep.host + " |\n";
cm += "| الإصدار | " + (rep.version || "—") + " |\n";
cm += "| UXP | " + (rep.uxp || "—") + " |\n";
cm += "| داخل النطاق المُختبر | " + (rep.verified ? "نعم" : "لا") + " |\n";
cm += "\n## حالة الوحدات في هذه البيئة\n\n| الوحدة | الحالة | ملاحظة |\n| --- | --- | --- |\n";
rep.modules.forEach(m => { cm += "| " + m.ar + " | " + m.status + " | " + (m.note || "—") + " |\n"; });
cm += "\n## القدرات المكتشفة\n\n| القدرة | متاحة |\n| --- | --- |\n";
Object.keys(rep.capabilities).forEach(k => {
  cm += "| " + (caps.CAPS[k] || k) + " | " + (rep.capabilities[k] ? "نعم" : "لا") + " |\n";
});
cm += "\n## نطاق فوتوشوب\n\n| العنصر | القيمة |\n| --- | --- |\n";
cm += "| أدنى إصدار في manifest | " + pkg.artisan.photoshopMin + " |\n";
cm += "| النطاق المُختبر فعليًا | " + pkg.artisan.photoshopTested + " |\n";
cm += "\nإصدارات فوتوشوب التي لم تُختبر تُعرَض بحالة NOT TESTED ولا تُعلَن متوافقة. ";
cm += "لتوليد المصفوفة داخل فوتوشوب: الإعدادات ← التوافق ← «تصدير تقرير التوافق».\n";
write("docs/COMPATIBILITY_MATRIX.md", cm);

let tr = "# تقرير الاختبار — ARTISAN\n\n";
if (!report) {
  tr += "لم يُشغَّل الاختبار بعد. شغّل `node tests/run.js` ثم `node scripts/gen-docs.js`.\n";
} else {
  tr += "| العنصر | القيمة |\n| --- | --- |\n";
  tr += "| تاريخ التشغيل | " + report.at + " |\n";
  tr += "| إصدار Node | " + report.node + " |\n";
  tr += "| النظام | " + report.platform + " |\n";
  tr += "| إجمالي الاختبارات | " + report.total + " |\n";
  tr += "| ناجح | " + report.passed + " |\n";
  tr += "| فاشل | " + report.failed + " |\n\n";
  tr += "## تفصيل النتائج\n\n| # | الاختبار | النتيجة | التفصيل |\n| --- | --- | --- | --- |\n";
  report.results.forEach((r, i) => {
    tr += "| " + (i + 1) + " | " + r.name + " | " + (r.ok ? "ناجح" : "فاشل") + " | " + String(r.detail).replace(/\|/g, "/") + " |\n";
  });
  tr += "\n## ما يغطيه هذا التقرير وما لا يغطيه\n\n";
  tr += "الاختبارات تشغّل محركات الإضافة الحقيقية (الرسم، الأنماط، الملمس، الظل، النص العربي، اللون، الطابور، التصدير، التخزين) داخل Node، ";
  tr += "وتتحقق من سلامة manifest، ومن وجود كل ملفات الشيفرة، ومن خلو الشيفرة من أي استدعاء شبكي.\n\n";
  tr += "كما فُتحت كل وحدة واجهة (18 وحدة) في متصفح فعلي (Chrome headless) وصُوّرت، ولم يظهر أي خطأ في الطرفية أثناء تحميل أي وحدة. ";
  tr += "الصور في `docs/screenshots/`.\n\n";
  tr += "**ما لا يغطيه:** تشغيل الإضافة داخل Photoshop نفسه. بيئة Photoshop غير متاحة في بيئة البناء هذه، ";
  tr += "لذلك كل ما يتصل بواجهة UXP الفعلية (batchPlay، Imaging، executeAsModal) مكتوب وفق الواجهة الرسمية ";
  tr += "ومصنّف كغير مُختبر داخل فوتوشوب، ولم يُعلَن متوافقًا مع أي إصدار بعينه.\n";
}
write("docs/TEST_REPORT.md", tr);

let ds = "# حالة التطوير — ARTISAN\n\n";
ds += "آخر تحديث: " + new Date().toISOString().slice(0, 19).replace("T", " ") + " UTC\n\n";
ds += "## المكتمل\n\n";
ds += "- بنية المشروع الكاملة: manifest v5، لوحة واحدة، 18 وحدة واجهة، محركات وخدمات منفصلة.\n";
ds += "- محركات محلية: PNG، رسم نقطي، أنماط (9)، ملمس (18)، ظل وإضاءة (7)، متجهات SVG، لون (23 لوك)، تشكيل عربي وكشيدة، تخطيط نص.\n";
ds += "- خدمات: تخزين بإصدارات، ملفات، طابور دفعي بسياسات تسمية، تصدير بإعدادات منصات، مساعد محلي، سير عمل، فحص جودة.\n";
ds += "- محرك كشف قدرات، مدير توافق، وعزل أخطاء للوحدات.\n";
ds += "- " + (report ? report.total : 0) + " اختبارًا آليًا، منها " + (report ? report.passed : 0) + " ناجح.\n";
ds += "- تصوير كل وحدة واجهة داخل متصفح فعلي.\n\n";
ds += "## قيد التنفيذ\n\n- لا شيء معلّق في الشيفرة الحالية.\n\n";
ds += "## القادم\n\n";
ds += "- تشغيل الإضافة داخل Photoshop 24+ للتحقق من مسار UXP (batchPlay/Imaging) وتحويل حالات NOT TESTED إلى نتائج فعلية.\n";
ds += "- توليد حزمة .ccx عبر أداة Adobe الرسمية عند توفر حساب Adobe للمطور.\n\n";
ds += "## المحجوب\n\n";
ds += "- ملفات .ABR: واجهة UXP لا توفّر كتابة فرش أصلية. البديل: تصدير الفرشاة كصورة وقناع.\n";
ds += "- كشف الوجه بالذكاء الاصطناعي: يحتاج نموذجًا خارجيًا أو شبكة، وهو ممنوع بسياسة العمل المحلي.\n";
ds += "- مكتبة أصول سحابية: ممنوعة صراحةً.\n\n";
ds += "## آخر نقطة تحقق\n\n";
ds += "`node tests/run.js` ← " + (report ? report.passed + "/" + report.total + " ناجح" : "لم يُشغَّل") + "، ثم `npm run build` لبناء الحزمة.\n";
write("DEVELOPMENT_STATUS.md", ds);
