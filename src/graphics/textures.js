/* ARTISAN — Texture & Overlay Lab generator.
   Every texture is procedural and local: no stock library, no download.
   Overlays return RGBA buffers meant to sit on their own layer above the art. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(require("./raster.js"), require("../core/util.js"));
  else { root.ARTISAN = root.ARTISAN || {}; root.ARTISAN.textures = factory(root.ARTISAN.raster, root.ARTISAN.util); }
})(typeof globalThis !== "undefined" ? globalThis : this, function (R, U) {
  "use strict";
  var clamp = U.clamp;

  var TYPES = [
    { id: "grain", ar: "حبيبات فيلم", en: "Film Grain", group: "noise" },
    { id: "noise", ar: "ضجيج", en: "Noise", group: "noise" },
    { id: "dust", ar: "غبار", en: "Dust", group: "noise" },
    { id: "scratches", ar: "خدوش", en: "Scratches", group: "noise" },
    { id: "paper", ar: "ورق", en: "Paper", group: "material" },
    { id: "concrete", ar: "خرسانة", en: "Concrete", group: "material" },
    { id: "fabric", ar: "قماش", en: "Fabric", group: "material" },
    { id: "metal", ar: "معدن", en: "Metal", group: "material" },
    { id: "rust", ar: "صدأ", en: "Rust", group: "material" },
    { id: "wood", ar: "خشب", en: "Wood", group: "material" },
    { id: "marble", ar: "رخام", en: "Marble", group: "material" },
    { id: "halftone", ar: "هافتون", en: "Halftone", group: "graphic" },
    { id: "clouds", ar: "سحاب", en: "Clouds", group: "atmosphere" },
    { id: "smoke", ar: "دخان", en: "Smoke", group: "atmosphere" },
    { id: "lightleak", ar: "تسريب ضوء", en: "Light Leaks", group: "light" },
    { id: "lightrays", ar: "أشعة ضوء", en: "Light Rays", group: "light" },
    { id: "scanlines", ar: "خطوط مسح", en: "Scanlines", group: "graphic" },
    { id: "vignette", ar: "تظليل حواف", en: "Vignette", group: "light" }
  ];

  var DEFAULTS = { type: "grain", size: 512, intensity: 60, scale: 1, seed: 12, color: "#ffffff", angle: 0 };

  function param(p) {
    var o = {};
    Object.keys(DEFAULTS).forEach(function (k) { o[k] = p && p[k] != null ? p[k] : DEFAULTS[k]; });
    return o;
  }

  function hex(h) {
    var s = String(h || "").replace("#", "");
    if (s.length === 3) s = s[0] + s[0] + s[1] + s[1] + s[2] + s[2];
    if (!/^[0-9a-fA-F]{6}$/.test(s)) return { r: 255, g: 255, b: 255 };
    return { r: parseInt(s.slice(0, 2), 16), g: parseInt(s.slice(2, 4), 16), b: parseInt(s.slice(4, 6), 16) };
  }

  function generate(input) {
    var p = param(input);
    var size = clamp(Math.round(p.size), 32, 4096);
    var b = R.buffer(size, size);
    var col = hex(p.color);
    var k = clamp(p.intensity / 100, 0, 1);
    var scale = Math.max(0.2, p.scale);
    var n = R.noise2D(p.seed);

    switch (p.type) {
      case "grain": {
        var r = U.rng(p.seed);
        for (var i = 0; i < size * size; i++) {
          var v = r();
          var a = Math.pow(Math.abs(v - 0.5) * 2, 2.2) * k;
          var x = i % size, y = (i / size) | 0;
          if (v > 0.5) R.blend(b, x, y, 255, 255, 255, a * 0.85);
          else R.blend(b, x, y, 0, 0, 0, a * 0.85);
        }
        break;
      }
      case "noise": {
        var nz = R.noise2D(p.seed + 1);
        for (var y1 = 0; y1 < size; y1++) for (var x1 = 0; x1 < size; x1++) {
          var v1 = R.fbm(nz, (x1 / size) * 40 * scale, (y1 / size) * 40 * scale, 3, 2, 0.5);
          R.blend(b, x1, y1, col.r, col.g, col.b, clamp((v1 - 0.4) * 2 * k, 0, 1));
        }
        break;
      }
      case "dust": {
        var rd = U.rng(p.seed + 5);
        var count = Math.round(90 * scale * (0.4 + k));
        for (var d = 0; d < count; d++) {
          var dx = rd() * size, dy = rd() * size;
          var rad = 0.5 + rd() * 1.6 * (0.5 + k);
          var al = (0.25 + rd() * 0.6) * k;
          R.fillCircle(b, dx, dy, rad, col.r, col.g, col.b, al);
        }
        break;
      }
      case "scratches": {
        var rs = U.rng(p.seed + 9);
        var sc = Math.round(16 * (0.4 + k * 1.6));
        for (var s = 0; s < sc; s++) {
          var sx = rs() * size;
          var len = size * (0.2 + rs() * 0.7);
          var ang = (rs() - 0.5) * 0.25 + U.deg2rad(p.angle);
          R.strokeLine(b, sx, rs() * size * 0.4, sx + Math.sin(ang) * len, rs() * size * 0.4 + Math.cos(ang) * len,
            0.6 + rs() * 1.4, col.r, col.g, col.b, (0.15 + rs() * 0.5) * k);
        }
        break;
      }
      case "paper": {
        var np = R.noise2D(p.seed + 21);
        for (var y2 = 0; y2 < size; y2++) for (var x2 = 0; x2 < size; x2++) {
          var f = R.fbm(np, (x2 / size) * 90 * scale, (y2 / size) * 90 * scale, 4, 2.2, 0.55);
          var fib = R.fbm(np, (x2 / size) * 6 * scale + 11, (y2 / size) * 6 * scale + 3, 2, 2, 0.5);
          var a2 = clamp((f - 0.45) * 1.6 + (fib - 0.5) * 0.5, 0, 1) * k * 0.55;
          R.blend(b, x2, y2, col.r, col.g, col.b, a2);
        }
        break;
      }
      case "concrete": {
        var nc = R.noise2D(p.seed + 33);
        for (var y3 = 0; y3 < size; y3++) for (var x3 = 0; x3 < size; x3++) {
          var c1 = R.fbm(nc, (x3 / size) * 18 * scale, (y3 / size) * 18 * scale, 5, 2.1, 0.55);
          var c2 = R.fbm(nc, (x3 / size) * 120 * scale, (y3 / size) * 120 * scale, 2, 2, 0.5);
          var v3 = c1 * 0.75 + c2 * 0.25;
          R.blend(b, x3, y3, col.r, col.g, col.b, clamp((v3 - 0.35) * 1.8, 0, 1) * k * 0.7);
        }
        break;
      }
      case "fabric": {
        var wv = Math.max(3, Math.round(6 * scale));
        for (var y4 = 0; y4 < size; y4++) for (var x4 = 0; x4 < size; x4++) {
          var wx = Math.pow(Math.sin((x4 / wv) * Math.PI) * 0.5 + 0.5, 1.4);
          var wy = Math.pow(Math.sin((y4 / wv) * Math.PI) * 0.5 + 0.5, 1.4);
          var twill = (((x4 / wv) | 0) + ((y4 / wv) | 0)) % 2 === 0 ? 1 : 0.78;
          var v4 = ((wx + wy) / 2) * twill;
          R.blend(b, x4, y4, col.r, col.g, col.b, clamp(v4, 0, 1) * k * 0.6);
        }
        break;
      }
      case "metal": {
        var nm = R.noise2D(p.seed + 44);
        for (var y5 = 0; y5 < size; y5++) for (var x5 = 0; x5 < size; x5++) {
          var streak = R.fbm(nm, (x5 / size) * 2 * scale, (y5 / size) * 160 * scale, 3, 2, 0.55);
          var sheen = 0.5 + 0.5 * Math.sin((y5 / size) * Math.PI * 2 * 2.2);
          var v5 = streak * 0.65 + sheen * 0.35;
          R.blend(b, x5, y5, col.r, col.g, col.b, clamp((v5 - 0.25) * 1.3, 0, 1) * k * 0.9);
        }
        break;
      }
      case "rust": {
        var nr = R.noise2D(p.seed + 55);
        for (var y6 = 0; y6 < size; y6++) for (var x6 = 0; x6 < size; x6++) {
          var v6 = R.fbm(nr, (x6 / size) * 9 * scale, (y6 / size) * 9 * scale, 5, 2.3, 0.55);
          var t6 = clamp((v6 - 0.42) * 3.4, 0, 1);
          R.blend(b, x6, y6, 150 + t6 * 60, 78 + t6 * 40, 32 + t6 * 20, t6 * k * 0.85);
        }
        break;
      }
      case "wood": {
        var nw = R.noise2D(p.seed + 66);
        for (var y7 = 0; y7 < size; y7++) for (var x7 = 0; x7 < size; x7++) {
          var g1 = R.fbm(nw, (x7 / size) * 9 * scale, (y7 / size) * 1.6 * scale, 4, 2.2, 0.55);
          var rings = Math.sin(g1 * 34 + (x7 / size) * 2.5);
          var v7 = 0.5 + rings * 0.5;
          R.blend(b, x7, y7, 120 + v7 * 70, 82 + v7 * 45, 48 + v7 * 26, k * 0.8);
        }
        break;
      }
      case "marble": {
        var nmb = R.noise2D(p.seed + 77);
        for (var y8 = 0; y8 < size; y8++) for (var x8 = 0; x8 < size; x8++) {
          var m1 = R.fbm(nmb, (x8 / size) * 4 * scale, (y8 / size) * 4 * scale, 5, 2.2, 0.55);
          var vein = Math.abs(Math.sin((x8 / size + m1 * 0.9) * Math.PI * 3.2));
          var v8 = Math.pow(1 - vein, 5);
          R.blend(b, x8, y8, col.r, col.g, col.b, clamp(v8, 0, 1) * k * 0.9);
        }
        break;
      }
      case "halftone": {
        var cell = Math.max(4, Math.round(7 * scale));
        for (var hy = 0; hy < size; hy += cell) for (var hx = 0; hx < size; hx += cell) {
          var rad = (cell / 2) * (0.15 + 0.85 * (1 - hy / size)) * (0.4 + k);
          R.fillCircle(b, hx + cell / 2, hy + cell / 2, rad, col.r, col.g, col.b, 1);
        }
        break;
      }
      case "clouds": case "smoke": {
        var ncl = R.noise2D(p.seed + 88);
        var soft = p.type === "smoke" ? 3.4 : 5;
        for (var y9 = 0; y9 < size; y9++) for (var x9 = 0; x9 < size; x9++) {
          var v9 = R.fbm(ncl, (x9 / size) * soft * scale, (y9 / size) * soft * scale, 6, 2.1, 0.55);
          var t9 = clamp((v9 - 0.46) * 3.2, 0, 1);
          R.blend(b, x9, y9, col.r, col.g, col.b, t9 * k * 0.9);
        }
        break;
      }
      case "lightleak": {
        var warm = hex("#ff8a3d"), warm2 = hex("#ffd36b");
        R.radialGradient(b, size * 0.18, size * 0.22, size * 0.95,
          [[0, warm.r, warm.g, warm.b, k * 0.95], [0.35, warm2.r, warm2.g, warm2.b, k * 0.55], [1, 0, 0, 0, 0]], 1);
        var b2 = R.buffer(size, size);
        R.radialGradient(b2, size * 0.92, size * 0.85, size * 0.7,
          [[0, 255, 120, 80, k * 0.7], [1, 0, 0, 0, 0]], 1);
        R.draw(b, b2, 0, 0, 1);
        break;
      }
      case "lightrays": {
        var rays = 14, cxp = size * 0.5, cyp = size * -0.15;
        for (var rr = 0; rr < rays; rr++) {
          var ang2 = (rr / rays) * Math.PI + 0.2;
          var ex = cxp + Math.cos(ang2) * size * 1.6, ey = cyp + Math.sin(ang2) * size * 1.6;
          R.strokeLine(b, cxp, cyp, ex, ey, size * 0.09, col.r, col.g, col.b, k * 0.10);
        }
        R.boxBlur(b, Math.max(2, Math.round(size * 0.02)), 2);
        break;
      }
      case "scanlines": {
        var gap = Math.max(2, Math.round(4 * scale));
        for (var sy = 0; sy < size; sy += gap) {
          R.fillRect(b, 0, sy, size, Math.max(1, Math.round(gap * 0.45)), 0, 0, 0, k * 0.55);
        }
        break;
      }
      case "vignette": {
        R.radialGradient(b, size / 2, size / 2, size * 0.72,
          [[0, 0, 0, 0, 0], [0.55, 0, 0, 0, k * 0.15], [1, 0, 0, 0, k * 0.85]], 1);
        break;
      }
      default: break;
    }
    return b;
  }

  /* destructive-looking filters that need the artwork pixels; applied to a copy */
  function chromatic(buf, amount) {
    amount = Math.max(1, Math.round(amount || 2));
    var src = R.cloneBuffer(buf);
    for (var y = 0; y < buf.h; y++) {
      for (var x = 0; x < buf.w; x++) {
        var i = R.idx(buf, x, y);
        var xr = Math.max(0, x - amount), xb = Math.min(buf.w - 1, x + amount);
        var ir = R.idx(src, xr, y), ib = R.idx(src, xb, y);
        buf.data[i] = src.data[ir];
        buf.data[i + 2] = src.data[ib + 2];
      }
    }
    return buf;
  }

  function glitch(buf, strength, seed) {
    var src = R.cloneBuffer(buf);
    var rnd = U.rng(seed || 3);
    var bands = 12;
    var bandH = Math.max(2, Math.floor(buf.h / bands));
    for (var band = 0; band < bands; band++) {
      if (rnd() > 0.55) continue;
      var shift = Math.round((rnd() - 0.5) * buf.w * 0.12 * (strength / 100 + 0.2));
      var y0 = band * bandH, y1 = Math.min(buf.h, y0 + bandH);
      for (var y = y0; y < y1; y++) {
        for (var x = 0; x < buf.w; x++) {
          var sx = ((x - shift) % buf.w + buf.w) % buf.w;
          var i = R.idx(buf, x, y), s = R.idx(src, sx, y);
          buf.data[i] = src.data[s]; buf.data[i + 1] = src.data[s + 1];
          buf.data[i + 2] = src.data[s + 2]; buf.data[i + 3] = src.data[s + 3];
        }
      }
    }
    return buf;
  }

  return { TYPES: TYPES, DEFAULTS: DEFAULTS, param: param, generate: generate,
    chromatic: chromatic, glitch: glitch };
});
