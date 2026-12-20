/* ARTISAN — interface strings. Arabic is the default (RTL), English is the
   second locale. Every key used by the UI lives here; nothing is fetched. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else { root.ARTISAN = root.ARTISAN || {}; root.ARTISAN.i18n = factory(); }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  var STRINGS = {
    ar: {
      "app.name": "ARTISAN",
      "app.tagline": "استوديو تصميم يعمل بالكامل داخل فوتوشوب وبدون إنترنت",
      "nav.dashboard": "الرئيسية", "nav.assets": "مكتبة الأصول", "nav.brush": "استوديو الفرش",
      "nav.shapes": "الأشكال والأنماط", "nav.textures": "الملمس والإضاءة", "nav.color": "مختبر الألوان",
      "nav.shadows": "الظل والإضاءة", "nav.typography": "الخطوط والعربية", "nav.retouch": "الريتوش والبورتريه",
      "nav.composition": "التكوين", "nav.mockups": "الموك أب", "nav.batch": "المعالجة الدفعية",
      "nav.export": "التصدير", "nav.assistant": "المساعد", "nav.workflow": "سير العمل",
      "nav.qc": "فحص الجودة", "nav.settings": "الإعدادات",
      "group.create": "إنشاء", "group.refine": "تحسين", "group.deliver": "التسليم", "group.system": "النظام",
      "action.apply": "تطبيق", "action.cancel": "إلغاء", "action.save": "حفظ", "action.delete": "حذف",
      "action.close": "إغلاق", "action.export": "تصدير", "action.import": "استيراد", "action.preview": "معاينة",
      "action.generate": "توليد", "action.reset": "إعادة ضبط", "action.retry": "إعادة المحاولة",
      "status.offline": "وضع محلي بالكامل", "status.ready": "جاهز", "status.busy": "جارٍ التنفيذ",
      "status.noDoc": "لا يوجد مستند مفتوح",
      "empty.noDoc": "افتح مستندًا في فوتوشوب لتظهر بياناته هنا",
      "msg.noNetwork": "هذه الإضافة لا تتصل بالإنترنت ولا تجمع أي بيانات.",
      "qc.pass": "سليم", "qc.warn": "تحذير", "qc.fail": "مشكلة",
      "matrix.implemented": "منفّذ ومُختبر", "matrix.partial": "منفّذ جزئيًا",
      "matrix.blocked": "ممنوع بواجهة فوتوشوب", "matrix.planned": "مخطّط"
    },
    en: {
      "app.name": "ARTISAN",
      "app.tagline": "A design studio that runs entirely inside Photoshop, offline",
      "nav.dashboard": "Dashboard", "nav.assets": "Asset Library", "nav.brush": "Brush Studio",
      "nav.shapes": "Shapes & Patterns", "nav.textures": "Texture & Overlay", "nav.color": "Color Lab",
      "nav.shadows": "Shadow & Light", "nav.typography": "Typography & Arabic", "nav.retouch": "Retouch & Portrait",
      "nav.composition": "Composition", "nav.mockups": "Mockups", "nav.batch": "Batch Studio",
      "nav.export": "Export", "nav.assistant": "Assistant", "nav.workflow": "Workflow",
      "nav.qc": "Quality Check", "nav.settings": "Settings",
      "group.create": "Create", "group.refine": "Refine", "group.deliver": "Deliver", "group.system": "System",
      "action.apply": "Apply", "action.cancel": "Cancel", "action.save": "Save", "action.delete": "Delete",
      "action.close": "Close", "action.export": "Export", "action.import": "Import", "action.preview": "Preview",
      "action.generate": "Generate", "action.reset": "Reset", "action.retry": "Retry",
      "status.offline": "Fully local", "status.ready": "Ready", "status.busy": "Working",
      "status.noDoc": "No document open",
      "empty.noDoc": "Open a document in Photoshop to see its snapshot here",
      "msg.noNetwork": "This plugin never connects to the network and collects nothing.",
      "qc.pass": "Pass", "qc.warn": "Warn", "qc.fail": "Fail",
      "matrix.implemented": "Implemented & tested", "matrix.partial": "Partially implemented",
      "matrix.blocked": "Blocked by Photoshop API", "matrix.planned": "Planned"
    }
  };

  var locale = "ar";

  function setLocale(l) { if (STRINGS[l]) locale = l; return locale; }
  function getLocale() { return locale; }
  function dir() { return locale === "ar" ? "rtl" : "ltr"; }
  function t(key, vars) {
    var table = STRINGS[locale] || STRINGS.ar;
    var s = table[key] || STRINGS.en[key] || key;
    if (vars) Object.keys(vars).forEach(function (k) { s = s.split("{" + k + "}").join(String(vars[k])); });
    return s;
  }
  function all() { return STRINGS; }

  return { t: t, setLocale: setLocale, getLocale: getLocale, dir: dir, all: all, LOCALES: ["ar", "en"] };
});
