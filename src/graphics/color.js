/* ARTISAN — colour science: parsing, WCAG contrast, perceptual difference,
   harmony, dominant colour extraction. Pure functions, no dependencies. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else { root.ARTISAN = root.ARTISAN || {}; root.ARTISAN.color = factory(); }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }

  function hexToRgb(hex) {
    var h = String(hex || "").trim().replace(/^#/, "");
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    if (!/^[0-9a-fA-F]{6}$/.test(h)) return { r: 0, g: 0, b: 0 };
    return { r: parseInt(h.slice(0, 2), 16), g: parseInt(h.slice(2, 4), 16), b: parseInt(h.slice(4, 6), 16) };
  }

  function toHex(rgb) {
    function p(v) { var s = clamp(Math.round(v), 0, 255).toString(16); return s.length === 1 ? "0" + s : s; }
    return "#" + p(rgb.r) + p(rgb.g) + p(rgb.b);
  }

  function rgbToHsl(rgb) {
    var r = rgb.r / 255, g = rgb.g / 255, b = rgb.b / 255;
    var max = Math.max(r, g, b), min = Math.min(r, g, b);
    var h = 0, s = 0, l = (max + min) / 2;
    var d = max - min;
    if (d !== 0) {
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
      else if (max === g) h = ((b - r) / d + 2) / 6;
      else h = ((r - g) / d + 4) / 6;
    }
    return { h: h * 360, s: s, l: l };
  }

  function hslToRgb(hsl) {
    var h = ((hsl.h % 360) + 360) % 360 / 360, s = clamp(hsl.s, 0, 1), l = clamp(hsl.l, 0, 1);
    if (s === 0) { var v = Math.round(l * 255); return { r: v, g: v, b: v }; }
    function hue2rgb(p, q, t) {
      if (t < 0) t += 1; if (t > 1) t -= 1;
      if (t < 1 / 6) return p + (q - p) * 6 * t;
      if (t < 1 / 2) return q;
      if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
      return p;
    }
    var q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
    return {
      r: Math.round(hue2rgb(p, q, h + 1 / 3) * 255),
      g: Math.round(hue2rgb(p, q, h) * 255),
      b: Math.round(hue2rgb(p, q, h - 1 / 3) * 255)
    };
  }

  /* sRGB relative luminance (WCAG 2.x) */
  function luminance(rgb) {
    function ch(c) { c = c / 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
    return 0.2126 * ch(rgb.r) + 0.7152 * ch(rgb.g) + 0.0722 * ch(rgb.b);
  }

  function contrastRatio(fg, bg) {
    var l1 = luminance(fg), l2 = luminance(bg);
    var hi = Math.max(l1, l2), lo = Math.min(l1, l2);
    return (hi + 0.05) / (lo + 0.05);
  }

  /* WCAG thresholds: normal text 4.5:1, large text (>=18.66px bold or >=24px) 3:1 */
  function wcag(ratio, sizeKey) {
    var large = sizeKey === "large";
    return {
      ratio: ratio,
      aa: ratio >= (large ? 3 : 4.5),
      aaa: ratio >= (large ? 4.5 : 7),
      largeText: large
    };
  }

  function rgbToXyz(rgb) {
    function ch(c) { c = c / 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
    var r = ch(rgb.r), g = ch(rgb.g), b = ch(rgb.b);
    return {
      x: r * 0.4124564 + g * 0.3575761 + b * 0.1804375,
      y: r * 0.2126729 + g * 0.7151522 + b * 0.0721750,
      z: r * 0.0193339 + g * 0.1191920 + b * 0.9503041
    };
  }

  function rgbToLab(rgb) {
    var xyz = rgbToXyz(rgb);
    var wx = 0.95047, wy = 1.0, wz = 1.08883;
    function f(t) { return t > 0.008856 ? Math.pow(t, 1 / 3) : 7.787 * t + 16 / 116; }
    var fx = f(xyz.x / wx), fy = f(xyz.y / wy), fz = f(xyz.z / wz);
    return { L: 116 * fy - 16, a: 500 * (fx - fy), b: 200 * (fy - fz) };
  }

  function deltaE76(c1, c2) {
    var a = rgbToLab(c1), b = rgbToLab(c2);
    return Math.sqrt(Math.pow(a.L - b.L, 2) + Math.pow(a.a - b.a, 2) + Math.pow(a.b - b.b, 2));
  }

  /* ARTISAN Visual Separation Score — a guidance metric, NOT a WCAG standard.
     Blends perceptual distance (deltaE) with lightness separation, because a
     subject can sit clearly apart from a background at the same luminance. */
  function visualSeparation(subject, background) {
    var dE = deltaE76(subject, background);
    var l1 = luminance(subject), l2 = luminance(background);
    var ldiff = Math.abs(l1 - l2) / Math.max(l1, l2, 0.05);
    var score = clamp(0.65 * clamp(dE / 60, 0, 1) + 0.35 * ldiff, 0, 1) * 100;
    var band = score >= 70 ? "strong" : score >= 45 ? "fair" : "weak";
    return { score: Math.round(score), deltaE: Math.round(dE * 10) / 10, lightnessDelta: Math.round(ldiff * 100), band: band };
  }

  function mix(a, b, t) {
    return { r: a.r + (b.r - a.r) * t, g: a.g + (b.g - a.g) * t, b: a.b + (b.b - a.b) * t };
  }

  function harmony(hex) {
    var hsl = rgbToHsl(hexToRgb(hex));
    function at(dh, ds, dl) {
      return toHex(hslToRgb({ h: hsl.h + dh, s: clamp(hsl.s + (ds || 0), 0, 1), l: clamp(hsl.l + (dl || 0), 0.06, 0.94) }));
    }
    return {
      base: toHex(hexToRgb(hex)),
      complementary: [at(180), at(180, -0.1, 0.12)],
      analogous: [at(-30), at(30)],
      triadic: [at(120), at(240)],
      accent: [at(0, 0.2, 0.18), at(0, 0.1, -0.2)]
    };
  }

  /* dominant colours via coarse 3D histogram + merging (deterministic, cheap) */
  function dominantColors(rgba, w, h, count) {
    count = count || 5;
    var buckets = {}, order = [];
    var step = Math.max(1, Math.floor(Math.sqrt((w * h) / 12000)));
    for (var y = 0; y < h; y += step) {
      for (var x = 0; x < w; x += step) {
        var i = (y * w + x) * 4;
        if (rgba[i + 3] < 40) continue;
        var r = rgba[i], g = rgba[i + 1], b = rgba[i + 2];
        var key = (r >> 4) + "," + (g >> 4) + "," + (b >> 4);
        if (!buckets[key]) { buckets[key] = { r: 0, g: 0, b: 0, n: 0 }; order.push(key); }
        var k = buckets[key];
        k.r += r; k.g += g; k.b += b; k.n++;
      }
    }
    var list = order.map(function (key) {
      var k = buckets[key];
      return { r: k.r / k.n, g: k.g / k.n, b: k.b / k.n, n: k.n };
    }).sort(function (a, b) { return b.n - a.n; });
    return list.slice(0, count).map(function (c) {
      return { hex: toHex(c), rgb: { r: Math.round(c.r), g: Math.round(c.g), b: Math.round(c.b) }, weight: c.n };
    });
  }

  return {
    clamp: clamp, hexToRgb: hexToRgb, toHex: toHex, rgbToHsl: rgbToHsl, hslToRgb: hslToRgb,
    luminance: luminance, contrastRatio: contrastRatio, wcag: wcag,
    rgbToLab: rgbToLab, deltaE76: deltaE76, visualSeparation: visualSeparation,
    mix: mix, harmony: harmony, dominantColors: dominantColors
  };
});
