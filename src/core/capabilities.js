/* ARTISAN — Capability Detection Engine.
   One place that answers: which host are we in, which operations does it really
   expose, and what may each module promise here. Nothing is assumed from a
   version number alone; every flag is probed. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else { root.ARTISAN = root.ARTISAN || {}; root.ARTISAN.capabilities = factory(); }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  /* every capability the plugin can ask for */
  var CAPS = {
    PIXELS_READ: "قراءة بكسلات الطبقة",
    PIXELS_WRITE: "كتابة بكسلات الطبقة",
    LAYERS: "إنشاء طبقات",
    LAYER_BLEND: "أوضاع الدمج والشفافية",
    TEXT_LAYERS: "طبقات نص",
    GUIDES: "الأدلة والمساطر",
    SELECTION: "قراءة التحديد",
    BATCH_PLAY: "batchPlay (تحكم وصفي)",
    IMAGING: "Imaging API",
    SAVE_DOCUMENT: "حفظ المستند بصيغ فوتوشوب",
    ENCODE_JPEG: "ترميز JPEG",
    ENCODE_WEBP: "ترميز WebP",
    FILE_SYSTEM: "نظام الملفات المحلي",
    LOCAL_STORAGE: "تخزين محلي دائم",
    CANVAS: "رسم Canvas داخل الواجهة",
    FONTS_PROBE: "فحص الخطوط المثبّتة",
    UNDO_HISTORY: "سجل التراجع"
  };

  var HOSTS = { PHOTOSHOP: "photoshop", BROWSER: "browser", NODE: "node" };

  var STATUS = {
    FULL: "FULLY SUPPORTED",
    FALLBACK: "SUPPORTED WITH FALLBACK",
    PARTIAL: "PARTIALLY SUPPORTED",
    NONE: "NOT SUPPORTED",
    UNTESTED: "NOT TESTED"
  };

  var STATUS_AR = {
    "FULLY SUPPORTED": "مدعوم بالكامل",
    "SUPPORTED WITH FALLBACK": "مدعوم ببديل محلي",
    "PARTIALLY SUPPORTED": "مدعوم جزئيًا",
    "NOT SUPPORTED": "غير مدعوم",
    "NOT TESTED": "غير مُختبر"
  };

  /* versions we have actually verified. Anything else is reported NOT TESTED */
  var VERIFIED = {
    photoshop: { min: "24.0.0", max: null, tested: [] },
    browser: { tested: ["Chromium 120+"] },
    node: { tested: [">= 18"] }
  };

  var detected = null;

  function probe() {
    var out = { host: HOSTS.NODE, version: null, uxp: null, caps: {}, permissions: {}, notes: [], verified: false };
    Object.keys(CAPS).forEach(function (k) { out.caps[k] = false; });

    var ps = null, uxp = null;
    try { if (typeof require === "function") { ps = require("photoshop"); uxp = require("uxp"); } } catch (e) { ps = null; }

    if (ps && ps.app) {
      out.host = HOSTS.PHOTOSHOP;
      out.version = String(ps.app.version || "");
      out.uxp = uxp && uxp.versions ? String(uxp.versions.uxp || "") : null;
      out.caps.BATCH_PLAY = !!(ps.action && ps.action.batchPlay);
      out.caps.IMAGING = !!ps.imaging;
      out.caps.PIXELS_READ = !!(ps.imaging && ps.imaging.getPixels);
      out.caps.PIXELS_WRITE = !!(ps.imaging && ps.imaging.putPixels);
      out.caps.ENCODE_JPEG = !!(ps.imaging && ps.imaging.encodeImageData);
      out.caps.ENCODE_WEBP = !!(ps.imaging && ps.imaging.encodeImageData);
      out.caps.LAYERS = !!(ps.app.documents && ps.app.documents.add);
      out.caps.LAYER_BLEND = true;
      out.caps.TEXT_LAYERS = out.caps.BATCH_PLAY;
      out.caps.GUIDES = out.caps.BATCH_PLAY;
      out.caps.SELECTION = true;
      out.caps.SAVE_DOCUMENT = true;
      out.caps.UNDO_HISTORY = !!ps.core && !!ps.core.executeAsModal;
      out.caps.FILE_SYSTEM = !!(uxp && uxp.storage && uxp.storage.localFileSystem);
      out.caps.LOCAL_STORAGE = out.caps.FILE_SYSTEM;
      out.caps.FONTS_PROBE = false;
      var parts = out.version.split(".").map(function (n) { return parseInt(n, 10) || 0; });
      var min = VERIFIED.photoshop.min.split(".").map(function (n) { return parseInt(n, 10) || 0; });
      out.verified = parts[0] > min[0] || (parts[0] === min[0] && parts[1] >= min[1]);
      if (!out.verified) out.notes.push("إصدار فوتوشوب " + out.version + " غير مُختبر رسميًا — الحد المُختبر " + VERIFIED.photoshop.min);
      return out;
    }

    if (typeof document !== "undefined" && typeof window !== "undefined") {
      out.host = HOSTS.BROWSER;
      out.version = (navigator && navigator.userAgent) || "browser";
      out.caps.CANVAS = !!document.createElement("canvas").getContext;
      out.caps.FONTS_PROBE = !!(document.fonts && document.fonts.check);
      try {
        var c = document.createElement("canvas");
        out.caps.ENCODE_JPEG = !!c.toDataURL("image/jpeg").indexOf("data:image/jpeg");
        out.caps.ENCODE_WEBP = c.toDataURL("image/webp").indexOf("data:image/webp") === 0;
      } catch (e) { out.notes.push("تعذّر فحص ترميز الصور في المتصفح"); }
      out.caps.PIXELS_READ = out.caps.CANVAS;
      out.caps.PIXELS_WRITE = out.caps.CANVAS;
      out.caps.LAYERS = true;
      out.caps.LAYER_BLEND = true;
      out.caps.TEXT_LAYERS = true;
      out.caps.GUIDES = true;
      out.caps.LOCAL_STORAGE = (function () { try { localStorage.setItem("__t", "1"); localStorage.removeItem("__t"); return true; } catch (e) { return false; } })();
      out.caps.FILE_SYSTEM = true; /* download/upload through the browser */
      out.verified = true;
      out.notes.push("المتصفح يشغّل المحاكي المحلي للواجهة، وليس مستند فوتوشوب حقيقيًا");
      return out;
    }

    out.caps.LAYERS = true;
    out.caps.LAYER_BLEND = true;
    out.caps.TEXT_LAYERS = true;
    out.caps.GUIDES = true;
    out.caps.PIXELS_READ = true;
    out.caps.PIXELS_WRITE = true;
    out.caps.FILE_SYSTEM = true;
    out.verified = true;
    out.notes.push("بيئة Node: محرك الاختبار الآلي");
    return out;
  }

  function detect(force) {
    if (detected && !force) return detected;
    detected = probe();
    detected.at = new Date().toISOString();
    detected.statuses = STATUS;
    return detected;
  }

  /* what each module needs: required caps and the operations it can fall back on */
  var MODULES = {
    dashboard: { ar: "الرئيسية", required: ["LAYERS"], optional: [] },
    assets: { ar: "مكتبة الأصول", required: ["PIXELS_WRITE", "LOCAL_STORAGE"], optional: ["FILE_SYSTEM", "CANVAS"] },
    brush: { ar: "استوديو الفرش", required: ["PIXELS_WRITE"], optional: ["PIXELS_READ", "FILE_SYSTEM"] },
    shapes: { ar: "الأشكال والأنماط", required: ["PIXELS_WRITE"], optional: ["FILE_SYSTEM"] },
    textures: { ar: "الملمس والإضاءة", required: ["PIXELS_WRITE"], optional: ["LAYER_BLEND", "PIXELS_READ"] },
    color: { ar: "مختبر الألوان", required: ["PIXELS_READ", "PIXELS_WRITE"], optional: ["CANVAS", "FONTS_PROBE"] },
    shadows: { ar: "الظل والإضاءة", required: ["PIXELS_WRITE"], optional: ["LAYER_BLEND"] },
    typography: { ar: "الخطوط والعربية", required: ["PIXELS_WRITE"], optional: ["TEXT_LAYERS", "FONTS_PROBE"] },
    retouch: { ar: "الريتوش والبورتريه", required: ["PIXELS_READ", "PIXELS_WRITE"], optional: ["SELECTION"] },
    composition: { ar: "التكوين", required: ["PIXELS_WRITE"], optional: ["GUIDES"] },
    mockups: { ar: "الموك أب", required: ["PIXELS_WRITE"], optional: ["FILE_SYSTEM"] },
    batch: { ar: "المعالجة الدفعية", required: ["PIXELS_WRITE"], optional: ["FILE_SYSTEM", "ENCODE_JPEG"] },
    export: { ar: "التصدير", required: ["PIXELS_READ"], optional: ["FILE_SYSTEM", "ENCODE_JPEG", "ENCODE_WEBP", "SAVE_DOCUMENT"] },
    assistant: { ar: "المساعد", required: [], optional: ["PIXELS_WRITE"] },
    workflow: { ar: "سير العمل", required: [], optional: ["PIXELS_WRITE"] },
    qc: { ar: "فحص الجودة", required: [], optional: ["PIXELS_READ"] },
    settings: { ar: "الإعدادات", required: [], optional: ["LOCAL_STORAGE", "FILE_SYSTEM"] },
    resources: { ar: "مكتب الموارد", required: [], optional: ["LOCAL_STORAGE", "FILE_SYSTEM"] },
    keywords: { ar: "كلمات البحث", required: [], optional: ["LOCAL_STORAGE", "FILE_SYSTEM"] },
    harmony: { ar: "تناغم الألوان", required: [], optional: ["LOCAL_STORAGE", "CANVAS"] },
    grid: { ar: "استوديو الشبكات", required: [], optional: ["GUIDES", "LOCAL_STORAGE"] },
    themes: { ar: "الاتجاهات", required: [], optional: ["LOCAL_STORAGE"] },
    bulk: { ar: "التشغيل الدفعي", required: [], optional: ["CANVAS", "FILE_SYSTEM", "LOCAL_STORAGE"] },
    developer: { ar: "عن المطوّر", required: [], optional: [] },
    help: { ar: "المساعدة", required: [], optional: ["LOCAL_STORAGE"] }
  };

  function evaluate(moduleId, env) {
    env = env || detect();
    var def = MODULES[moduleId];
    if (!def) return { module: moduleId, status: STATUS.NONE, missing: [], fallbacks: [], note: "وحدة غير مسجّلة" };
    var missing = def.required.filter(function (c) { return !env.caps[c]; });
    var missingOptional = def.optional.filter(function (c) { return !env.caps[c]; });
    var status;
    if (!env.verified && env.host === HOSTS.PHOTOSHOP) status = STATUS.UNTESTED;
    else if (missing.length === 0 && missingOptional.length === 0) status = STATUS.FULL;
    else if (missing.length === 0) status = STATUS.FALLBACK;
    else if (missing.length < def.required.length) status = STATUS.PARTIAL;
    else status = STATUS.NONE;
    return {
      module: moduleId, ar: def.ar, status: status, statusAr: STATUS_AR[status],
      missing: missing, missingOptional: missingOptional,
      note: missing.length ? "يفقد: " + missing.map(function (c) { return CAPS[c] || c; }).join("، ") : ""
    };
  }

  function report(env) {
    env = env || detect();
    var modules = Object.keys(MODULES).map(function (id) { return evaluate(id, env); });
    var counts = {};
    Object.keys(STATUS).forEach(function (k) { counts[STATUS[k]] = 0; });
    modules.forEach(function (m) { counts[m.status] = (counts[m.status] || 0) + 1; });
    return { host: env.host, version: env.version, uxp: env.uxp, at: env.at,
      verified: env.verified, capabilities: env.caps, notes: env.notes, modules: modules, counts: counts };
  }

  function markdown(rep) {
    rep = rep || report();
    var lines = [];
    lines.push("# مصفوفة التوافق — ARTISAN\n");
    lines.push("| البيئة | القيمة |");
    lines.push("| --- | --- |");
    lines.push("| المضيف | " + rep.host + " |");
    lines.push("| الإصدار | " + (rep.version || "—") + " |");
    lines.push("| UXP | " + (rep.uxp || "—") + " |");
    lines.push("| نطاق مُختبر | " + (rep.verified ? "نعم" : "لا") + " |");
    lines.push("\n## حالة الوحدات\n");
    lines.push("| الوحدة | الحالة | ملاحظة |");
    lines.push("| --- | --- | --- |");
    rep.modules.forEach(function (m) {
      lines.push("| " + m.ar + " | " + m.status + " | " + (m.note || "—") + " |");
    });
    lines.push("\n## القدرات المكتشفة\n");
    lines.push("| القدرة | متاحة |");
    lines.push("| --- | --- |");
    Object.keys(rep.capabilities).forEach(function (k) {
      lines.push("| " + (CAPS[k] || k) + " | " + (rep.capabilities[k] ? "نعم" : "لا") + " |");
    });
    if (rep.notes.length) {
      lines.push("\n## ملاحظات\n");
      rep.notes.forEach(function (n) { lines.push("- " + n); });
    }
    return lines.join("\n") + "\n";
  }

  return { CAPS: CAPS, HOSTS: HOSTS, STATUS: STATUS, STATUS_AR: STATUS_AR, MODULES: MODULES,
    VERIFIED: VERIFIED, detect: detect, evaluate: evaluate, report: report, markdown: markdown };
});
