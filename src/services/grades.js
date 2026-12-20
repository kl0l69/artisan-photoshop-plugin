/* ARTISAN — colour grading engine.
   A grade is a set of controls; controls compile into a 3x256 lookup table plus
   a saturation/vibrance pass. The panel preview and the Photoshop adjustment
   both come from this one table, so what you preview is what gets applied. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(require("../core/util.js"));
  else { root.ARTISAN = root.ARTISAN || {}; root.ARTISAN.grades = factory(root.ARTISAN.util); }
})(typeof globalThis !== "undefined" ? globalThis : this, function (U) {
  "use strict";
  var clamp = U.clamp;

  var NEUTRAL = {
    exposure: 0, contrast: 0, highlights: 0, shadows: 0, whites: 0, blacks: 0,
    temperature: 0, tint: 0, vibrance: 0, saturation: 0, gamma: 1, fade: 0
  };

  function merge(base, over) {
    var out = {};
    Object.keys(NEUTRAL).forEach(function (k) { out[k] = base && base[k] != null ? base[k] : NEUTRAL[k]; });
    Object.keys(over || {}).forEach(function (k) { if (over[k] != null) out[k] = over[k]; });
    return out;
  }

  /* Build 3 channel LUTs (Float32 3*256, values 0..1) */
  function buildLUT(controls) {
    var c = merge(NEUTRAL, controls);
    var lut = new Float32Array(3 * 256);
    var expMul = Math.pow(2, c.exposure / 50); /* +-100 = +-2 stops */
    var contrast = c.contrast / 100;
    var hi = c.highlights / 100, sh = c.shadows / 100;
    var wh = c.whites / 100, bk = c.blacks / 100;
    var temp = c.temperature / 100, tint = c.tint / 100;
    var fade = c.fade / 100;
    var gamma = c.gamma > 0 ? c.gamma : 1;
    var chanBias = [temp * 0.10, tint * 0.06, -temp * 0.10];

    for (var ch = 0; ch < 3; ch++) {
      for (var v = 0; v < 256; v++) {
        var x = v / 255;
        x = Math.pow(x, gamma);
        x *= expMul;
        /* contrast pivot at 0.5, smooth S-curve */
        x = clamp(0.5 + (x - 0.5) * (1 + contrast) + contrast * 0.12 * Math.sin((x - 0.5) * Math.PI), 0, 1);
        /* shadows lift / highlights recovery */
        var shadowW = Math.pow(1 - x, 2.2);
        var highW = Math.pow(x, 2.2);
        x += sh * 0.30 * shadowW;
        x -= hi * 0.30 * highW;
        x += wh * 0.22 * highW;
        x -= bk * 0.22 * shadowW;
        /* channel temperature / tint bias, weighted to midtones */
        x += chanBias[ch] * (0.35 + 0.65 * Math.sin(Math.PI * clamp(x, 0, 1)));
        /* film fade lifts blacks */
        x = x * (1 - fade * 0.35) + fade * 0.12;
        lut[ch * 256 + v] = clamp(x, 0, 1);
      }
    }
    return { lut: lut, controls: c };
  }

  /* apply LUT + saturation to an RGBA buffer in place */
  function applyToBuffer(rgba, lut, controls) {
    var c = merge(NEUTRAL, controls);
    var sat = 1 + c.saturation / 100;
    var vib = c.vibrance / 100;
    for (var i = 0; i < rgba.length; i += 4) {
      var r = lut[rgba[i]] * 255;
      var g = lut[256 + rgba[i + 1]] * 255;
      var b = lut[512 + rgba[i + 2]] * 255;
      if (sat !== 1 || vib !== 0) {
        var l = 0.2126 * r + 0.7152 * g + 0.0722 * b;
        var mx = Math.max(r, g, b), mn = Math.min(r, g, b);
        var cur = mx <= 0 ? 0 : (mx - mn) / mx;
        var k = sat + vib * (1 - cur) * 1.6;
        r = l + (r - l) * k; g = l + (g - l) * k; b = l + (b - l) * k;
      }
      rgba[i] = clamp(r, 0, 255);
      rgba[i + 1] = clamp(g, 0, 255);
      rgba[i + 2] = clamp(b, 0, 255);
    }
    return rgba;
  }

  /* LUT -> Photoshop curves control points (per channel, 0..255) */
  function lutToCurvePoints(lut, samples) {
    samples = samples || 9;
    var out = [];
    for (var ch = 0; ch < 3; ch++) {
      var pts = [];
      for (var s = 0; s < samples; s++) {
        var x = Math.round((s / (samples - 1)) * 255);
        var y = Math.round(clamp(lut[ch * 256 + x], 0, 1) * 255);
        pts.push([x, y]);
      }
      out.push(pts);
    }
    return out;
  }

  /* default look library (Arabic-first labels) */
  var LOOKS = [
    { id: "natural", ar: "طبيعي", en: "Natural", c: {} },
    { id: "clean", ar: "نظيف", en: "Clean", c: { contrast: 8, whites: 10, vibrance: 6 } },
    { id: "raw", ar: "خام وواضح", en: "Raw & Clear", c: { contrast: 14, blacks: -10, saturation: -6 } },
    { id: "soft", ar: "ناعم وهادئ", en: "Soft & Calm", c: { contrast: -12, shadows: 14, fade: 10, saturation: -8 } },
    { id: "warm", ar: "دافئ", en: "Warm", c: { temperature: 22, exposure: 4 } },
    { id: "cool", ar: "بارد", en: "Coolness", c: { temperature: -22, tint: -4 } },
    { id: "cinematic", ar: "سينمائي", en: "Cinematic", c: { contrast: 20, shadows: 16, temperature: -10, tint: 6, saturation: -10 } },
    { id: "moody", ar: "غامق مزاجي", en: "Moody", c: { exposure: -8, contrast: 24, shadows: -10, saturation: -18, blacks: -14 } },
    { id: "vintage", ar: "فينتاج", en: "Vintage", c: { fade: 26, temperature: 14, saturation: -18, contrast: -6 } },
    { id: "filmic", ar: "فيلمي", en: "Filmic", c: { fade: 16, contrast: 12, highlights: 12, temperature: 6 } },
    { id: "editorial", ar: "تحريري", en: "Editorial", c: { contrast: 16, vibrance: -8, blacks: -8 } },
    { id: "muted", ar: "باهت", en: "Muted", c: { saturation: -28, contrast: -4, shadows: 8 } },
    { id: "pastel", ar: "باستيل", en: "Pastel", c: { saturation: -12, shadows: 22, fade: 18, temperature: 8 } },
    { id: "vibrant", ar: "حيوي", en: "Vibrant", c: { vibrance: 34, contrast: 10 } },
    { id: "minimal", ar: "بسيط", en: "Minimal", c: { contrast: 6, saturation: -6, whites: 8 } },
    { id: "dramatic", ar: "دراماتيكي", en: "Dramatic", c: { contrast: 34, blacks: -18, highlights: -8 } },
    { id: "dreamy", ar: "حالم", en: "Dreamy", c: { shadows: 26, fade: 24, saturation: -6, gamma: 1.08 } },
    { id: "golden", ar: "الساعة الذهبية", en: "Golden Hour", c: { temperature: 30, highlights: 12, vibrance: 12 } },
    { id: "coldblue", ar: "أزرق بارد", en: "Cold Blue", c: { temperature: -28, tint: -8, contrast: 12 } },
    { id: "earthy", ar: "ترابي", en: "Earthy", c: { temperature: 16, tint: 8, saturation: -14 } },
    { id: "luxury", ar: "فخم", en: "Luxury", c: { contrast: 18, blacks: -12, temperature: 8, vibrance: -6 } },
    { id: "mono", ar: "أبيض وأسود", en: "Monochrome", c: { saturation: -100, contrast: 12, blacks: -6 } },
    { id: "matte", ar: "مطفي", en: "Matte", c: { fade: 30, contrast: 10, saturation: -10 } }
  ];

  function lookById(id) {
    for (var i = 0; i < LOOKS.length; i++) if (LOOKS[i].id === id) return LOOKS[i];
    return LOOKS[0];
  }

  return { NEUTRAL: NEUTRAL, merge: merge, buildLUT: buildLUT, applyToBuffer: applyToBuffer,
    lutToCurvePoints: lutToCurvePoints, LOOKS: LOOKS, lookById: lookById };
});
