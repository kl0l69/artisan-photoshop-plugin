/* ARTISAN — quality control and design inspector.
   Every check returns a level and the measured value, so the panel can show
   the number behind the verdict instead of a vague warning. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(require("../graphics/color.js"), require("../core/util.js"));
  else { root.ARTISAN = root.ARTISAN || {}; root.ARTISAN.qc = factory(root.ARTISAN.color, root.ARTISAN.util); }
})(typeof globalThis !== "undefined" ? globalThis : this, function (C, U) {
  "use strict";

  var MIN_DPI_PRINT = 300, MIN_DPI_WEB = 72;

  function level(ok, warn) { return ok ? "pass" : (warn ? "warn" : "fail"); }

  function checkResolution(doc) {
    if (!doc) return { id: "resolution", level: "warn", ar: "لا يوجد مستند مفتوح", value: null };
    var dpi = doc.resolution || 72;
    var big = doc.width >= 1500 && doc.height >= 1500;
    if (dpi >= 150) {
      return { id: "resolution", level: level(dpi >= MIN_DPI_PRINT, dpi >= MIN_DPI_PRINT * 0.66),
        ar: "الدقة " + Math.round(dpi) + "ppi (المطلوب " + MIN_DPI_PRINT + "ppi للطباعة)", value: dpi, need: MIN_DPI_PRINT };
    }
    /* a large canvas at low ppi is usually a print file with the wrong setting */
    return { id: "resolution", level: big ? "warn" : "pass",
      ar: "الدقة " + Math.round(dpi) + "ppi" + (big ? " على مقاس كبير — راجعها قبل الطباعة" : " مناسبة للويب"),
      value: dpi, need: big ? MIN_DPI_PRINT : MIN_DPI_WEB };
  }

  function checkSize(doc) {
    if (!doc) return { id: "size", level: "warn", ar: "لا يوجد مستند", value: null };
    var small = doc.width < 600 || doc.height < 600;
    return { id: "size", level: level(!small, true),
      ar: "المقاس " + doc.width + "×" + doc.height + (small ? " صغير للطباعة أو العرض الكبير" : " مناسب"), value: doc.width + "x" + doc.height };
  }

  function checkLayers(doc, layers) {
    if (!layers || !layers.length) return { id: "layers", level: "warn", ar: "لا توجد طبقات", value: 0 };
    var unnamed = 0, hidden = 0, i;
    for (i = 0; i < layers.length; i++) {
      if (/^(Layer|طبقة)\s*\d*$/i.test(layers[i].name || "")) unnamed++;
      if (layers[i].visible === false) hidden++;
    }
    return { id: "layers", level: level(unnamed === 0, unnamed <= 2),
      ar: layers.length + " طبقة، " + unnamed + " بلا اسم واضح، " + hidden + " مخفية", value: { total: layers.length, unnamed: unnamed, hidden: hidden } };
  }

  function checkContrast(fg, bg, large) {
    var ratio = C.contrastRatio(C.hexToRgb(fg), C.hexToRgb(bg));
    var need = large ? 3 : 4.5;
    return { id: "contrast", level: level(ratio >= need, ratio >= need * 0.8),
      ar: "تباين النص " + Math.round(ratio * 100) / 100 + ":1 (المطلوب " + need + ":1)", value: ratio, need: need };
  }

  function checkSafeArea(doc, marginMm) {
    if (!doc) return { id: "safe", level: "warn", ar: "لا يوجد مستند", value: null };
    var mm = marginMm == null ? 5 : marginMm;
    var px = Math.round((mm / 25.4) * (doc.resolution || 300));
    var ok = px * 2 < Math.min(doc.width, doc.height) * 0.5;
    return { id: "safe", level: level(ok, true),
      ar: "منطقة آمنة " + mm + "مم = " + px + "px من كل جهة" + (ok ? "" : " — كبيرة على المقاس"), value: px };
  }

  function checkPalette(colors, maxColors) {
    var list = colors || [];
    var max = maxColors || 6;
    return { id: "palette", level: level(list.length <= max, list.length <= max + 2),
      ar: list.length + " لونًا أساسيًا (المقترح ≤ " + max + ")", value: list.length };
  }

  function checkTextSize(size, large) {
    var min = large ? 24 : 12;
    return { id: "textsize", level: level(size >= min, size >= min * 0.8),
      ar: "حجم النص " + size + "pt (الحد الأدنى " + min + "pt)", value: size, need: min };
  }

  function run(doc, extra) {
    extra = extra || {};
    var results = [checkResolution(doc), checkSize(doc), checkLayers(doc, extra.layers), checkSafeArea(doc, extra.marginMm)];
    if (extra.textColor && extra.bgColor) results.push(checkContrast(extra.textColor, extra.bgColor, extra.largeText));
    if (extra.textSize) results.push(checkTextSize(extra.textSize, extra.largeText));
    if (extra.colors) results.push(checkPalette(extra.colors, extra.maxColors));
    var fails = 0, warns = 0, i;
    for (i = 0; i < results.length; i++) {
      if (results[i].level === "fail") fails++;
      if (results[i].level === "warn") warns++;
    }
    return { at: new Date().toISOString(), results: results, fails: fails, warns: warns,
      verdict: fails ? "fail" : (warns ? "warn" : "pass") };
  }

  function toMarkdown(report) {
    return "| الفحص | النتيجة | القياس |\n| --- | --- | --- |\n" + report.results.map(function (r) {
      return "| " + r.ar + " | " + r.level + " | " + JSON.stringify(r.value) + " |";
    }).join("\n");
  }

  return { run: run, checkResolution: checkResolution, checkSize: checkSize, checkLayers: checkLayers,
    checkContrast: checkContrast, checkSafeArea: checkSafeArea, checkPalette: checkPalette,
    checkTextSize: checkTextSize, toMarkdown: toMarkdown };
});
