/* ARTISAN — typography: type scale, Arabic-aware line layout, font pairs and
   text effect recipes. No font files are bundled: the studio lists families
   that ship with Photoshop or the OS and reports what is actually available. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(require("../core/util.js"), require("./arabic.js"));
  else { root.ARTISAN = root.ARTISAN || {}; root.ARTISAN.typography = factory(root.ARTISAN.util, root.ARTISAN.arabic); }
})(typeof globalThis !== "undefined" ? globalThis : this, function (U, AR) {
  "use strict";

  var SCALES = [
    { id: "minor-second", ar: "ثانية صغرى", ratio: 1.067 },
    { id: "major-second", ar: "ثانية كبرى", ratio: 1.125 },
    { id: "minor-third", ar: "ثالثة صغرى", ratio: 1.2 },
    { id: "major-third", ar: "ثالثة كبرى", ratio: 1.25 },
    { id: "perfect-fourth", ar: "رابعة تامة", ratio: 1.333 },
    { id: "perfect-fifth", ar: "خامسة تامة", ratio: 1.5 },
    { id: "golden", ar: "النسبة الذهبية", ratio: 1.618 }
  ];

  /* families that are commonly installed with Adobe apps or the OS; the studio
     verifies availability at runtime and marks the rest as not installed */
  var ARABIC_FONTS = [
    { family: "Adobe Arabic", ps: "AdobeArabic-Regular", ar: "أدوبي عربي", style: "naskh" },
    { family: "Myriad Arabic", ps: "MyriadArabic-Regular", ar: "ميرياد عربي", style: "sans" },
    { family: "Noto Naskh Arabic", ps: "NotoNaskhArabic-Regular", ar: "نوتو نسخ", style: "naskh" },
    { family: "Noto Kufi Arabic", ps: "NotoKufiArabic-Regular", ar: "نوتو كوفي", style: "kufi" },
    { family: "Cairo", ps: "Cairo-Regular", ar: "القاهرة", style: "sans" },
    { family: "Tajawal", ps: "Tajawal-Regular", ar: "تجوال", style: "sans" },
    { family: "Amiri", ps: "Amiri-Regular", ar: "أميري", style: "naskh" },
    { family: "Reem Kufi", ps: "ReemKufi-Regular", ar: "ريم كوفي", style: "kufi" },
    { family: "Almarai", ps: "Almarai-Regular", ar: "المراعي", style: "sans" },
    { family: "Aref Ruqaa", ps: "ArefRuqaa-Regular", ar: "عارف رقعة", style: "ruqaa" },
    { family: "Lateef", ps: "Lateef-Regular", ar: "لطيف", style: "naskh" },
    { family: "Scheherazade New", ps: "ScheherazadeNew-Regular", ar: "شهرزاد", style: "naskh" }
  ];

  var LATIN_FONTS = [
    { family: "Inter", style: "sans" }, { family: "Helvetica Neue", style: "sans" },
    { family: "Myriad Pro", style: "sans" }, { family: "Source Sans 3", style: "sans" },
    { family: "Playfair Display", style: "serif" }, { family: "Georgia", style: "serif" },
    { family: "IBM Plex Mono", style: "mono" }, { family: "JetBrains Mono", style: "mono" }
  ];

  var PAIRS = [
    { ar: "Cairo", latin: "Inter", note: "عربي حديث مع لاتيني محايد — واجهات وتقارير" },
    { ar: "Noto Kufi Arabic", latin: "Inter", note: "كوفي هندسي مع لاتيني نظيف — هوية بصرية" },
    { ar: "Amiri", latin: "Playfair Display", note: "نسخ كلاسيكي مع سيرِف — كتب ومطبوعات" },
    { ar: "Tajawal", latin: "Source Sans 3", note: "عربي إنساني مع لاتيني تقني — عروض" },
    { ar: "Reem Kufi", latin: "IBM Plex Mono", note: "كوفي مع مونو — ملصقات وتغليف" },
    { ar: "Almarai", latin: "Helvetica Neue", note: "عربي محايد مع هيلفيتيكا — واجهات كثيفة" }
  ];

  var EFFECTS = [
    { id: "none", ar: "بدون" },
    { id: "shadow", ar: "ظل ناعم" },
    { id: "outline", ar: "حدود" },
    { id: "gradient", ar: "تدرج" },
    { id: "emboss", ar: "نقش" },
    { id: "neon", ar: "نيون" },
    { id: "glass", ar: "زجاج" }
  ];

  var DEFAULTS = {
    fontFamily: "Cairo", fontSize: 48, lineHeight: 1.75, tracking: 0,
    align: "right", direction: "rtl", kashida: true, maxKashidaPerSlot: 3,
    caseTransform: "none", weight: 400
  };

  function typeScale(base, ratio, steps) {
    var out = [];
    for (var i = -1; i < (steps || 7) - 1; i++) out.push(Math.round(base * Math.pow(ratio, i) * 10) / 10);
    return out;
  }

  function wrap(text, maxWidth, measure) {
    var words = String(text).split(/\s+/).filter(Boolean);
    var lines = [], line = "";
    for (var i = 0; i < words.length; i++) {
      var candidate = line ? line + " " + words[i] : words[i];
      if (measure(candidate) <= maxWidth || !line) line = candidate;
      else { lines.push(line); line = words[i]; }
    }
    if (line) lines.push(line);
    return lines;
  }

  /* full layout: wrap, then either flush the lines or justify them with kashida */
  function layout(text, opts, measure) {
    var o = Object.assign({}, DEFAULTS, opts || {});
    var maxW = o.maxWidth || 800;
    var lines = String(text).indexOf("\n") >= 0 ? String(text).split("\n") : wrap(text, maxW, measure);
    var out = [], blockWidth = 0;
    lines.forEach(function (ln) {
      var w = measure(ln);
      var entry = { text: ln, width: w, kashidas: 0 };
      if (o.justify && o.kashida && w < maxW) {
        var j = AR.justifyKashida(ln, maxW, measure, { maxPerSlot: o.maxKashidaPerSlot });
        if (j.added > 0) { entry.text = j.text; entry.width = j.achieved; entry.kashidas = j.added; }
      }
      blockWidth = Math.max(blockWidth, entry.width);
      out.push(entry);
    });
    return { lines: out, width: blockWidth, lineHeightPx: Math.round(o.fontSize * o.lineHeight),
      direction: o.direction, align: o.align, options: o };
  }

  /* Photoshop needs the PostScript name, not the family name: "Cairo" is
     rejected where "Cairo-Regular" is accepted */
  function postscriptName(family) {
    for (var i = 0; i < ARABIC_FONTS.length; i++) {
      if (ARABIC_FONTS[i].family === family) return ARABIC_FONTS[i].ps;
    }
    return String(family || "").replace(/[\s]+/g, "") + "-Regular";
  }

  function availableFonts(test) {
    return ARABIC_FONTS.map(function (f) {
      return Object.assign({}, f, { installed: test ? !!test(f.family) : null });
    });
  }

  function effectCss(effect, colors) {
    var c = colors || {};
    switch (effect) {
      case "shadow": return "text-shadow: 0 2px 6px rgba(0,0,0,.55)";
      case "outline": return "-webkit-text-stroke: 1.5px " + (c.stroke || "#0b0d10");
      case "gradient": return "background:linear-gradient(180deg," + (c.from || "#7cc4ff") + "," + (c.to || "#a97bff") + ");-webkit-background-clip:text;background-clip:text;color:transparent";
      case "emboss": return "text-shadow:0 1px 0 rgba(255,255,255,.35),0 -1px 0 rgba(0,0,0,.45)";
      case "neon": return "text-shadow:0 0 6px " + (c.glow || "#5ac8ff") + ",0 0 18px " + (c.glow || "#5ac8ff");
      case "glass": return "color:rgba(255,255,255,.75);text-shadow:0 1px 0 rgba(255,255,255,.25)";
      default: return "none";
    }
  }

  function validate(o) {
    var issues = [];
    o = Object.assign({}, DEFAULTS, o || {});
    if (o.tracking && /[\u0600-\u06FF]/.test(o.text || "")) {
      issues.push({ level: "warn", ar: "التتبّع الرقمي (tracking) يفصل اتصال الحروف العربية؛ استخدم الكشيدة.", en: "Tracking breaks Arabic joins; use kashida." });
    }
    if (o.fontSize && o.fontSize < 8) issues.push({ level: "warn", ar: "حجم الخط أقل من 8pt — غير مقروء في الطباعة.", en: "Font size below 8pt." });
    if (o.lineHeight && o.lineHeight < 1.4 && /[\u0600-\u06FF]/.test(o.text || "")) {
      issues.push({ level: "warn", ar: "تباعد الأسطر أقل من 1.4 قد يسبب تصادم التشكيل في العربية.", en: "Line height under 1.4 can clash Arabic diacritics." });
    }
    return issues;
  }

  return { SCALES: SCALES, ARABIC_FONTS: ARABIC_FONTS, LATIN_FONTS: LATIN_FONTS, PAIRS: PAIRS,
    EFFECTS: EFFECTS, DEFAULTS: DEFAULTS, typeScale: typeScale, wrap: wrap, layout: layout,
    availableFonts: availableFonts, postscriptName: postscriptName, effectCss: effectCss, validate: validate };
});
