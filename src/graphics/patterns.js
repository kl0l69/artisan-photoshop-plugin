/* ARTISAN — pattern generator. Every pattern is drawn into an RGBA buffer and
   tiles seamlessly when "seamless" is on (drawing wraps across both edges). */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(require("./raster.js"), require("../core/util.js"));
  else { root.ARTISAN = root.ARTISAN || {}; root.ARTISAN.patterns = factory(root.ARTISAN.raster, root.ARTISAN.util); }
})(typeof globalThis !== "undefined" ? globalThis : this, function (R, U) {
  "use strict";
  var clamp = U.clamp;

  var TYPES = [
    { id: "checkerboard", ar: "رقعة شطرنج", en: "Checkerboard" },
    { id: "dots", ar: "نقاط", en: "Dots" },
    { id: "waves", ar: "أمواج", en: "Waves" },
    { id: "grid", ar: "شبكة", en: "Grid" },
    { id: "lines", ar: "خطوط", en: "Lines" },
    { id: "halftone", ar: "هافتون", en: "Halftone" },
    { id: "geometric", ar: "هندسي", en: "Geometric" },
    { id: "organic", ar: "عضوي", en: "Organic" },
    { id: "texture", ar: "ملمس شبكي", en: "Texture-like" }
  ];

  var DEFAULTS = {
    type: "checkerboard", size: 512, scale: 32, thickness: 2, angle: 0,
    density: 50, jitter: 0, seed: 7, seamless: true,
    fg: "#e9edf4", bg: "#12151a", alpha: 1, bgAlpha: 0
  };

  function param(p) {
    var o = {};
    Object.keys(DEFAULTS).forEach(function (k) { o[k] = p && p[k] != null ? p[k] : DEFAULTS[k]; });
    return o;
  }

  function drawWrapped(buf, fn, p) {
    fn(0, 0);
    if (!p.seamless) return;
    var w = buf.w, h = buf.h;
    fn(-w, 0); fn(w, 0); fn(0, -h); fn(0, h);
    fn(-w, -h); fn(w, -h); fn(-w, h); fn(w, h);
  }

  function generate(input) {
    var p = param(input);
    var size = clamp(Math.round(p.size), 32, 4096);
    /* Rotating a tiled pattern breaks seamlessness, so it is done once on a
       double-size field and cropped back: no empty corners, no clipped content. */
    if (p.angle && p.type !== "lines" && p.type !== "halftone") {
      var big = generate({ type: p.type, size: size * 2, scale: p.scale, thickness: p.thickness,
        angle: 0, density: p.density, jitter: p.jitter, seed: p.seed, seamless: p.seamless,
        fg: p.fg, bg: p.bg, alpha: p.alpha, bgAlpha: p.bgAlpha });
      var rot = R.rotate(big, p.angle);
      var out = R.buffer(size, size);
      R.draw(out, rot, -Math.floor((rot.w - size) / 2), -Math.floor((rot.h - size) / 2), 1);
      return out;
    }
    var buf = R.buffer(size, size);
    var fg = hex(p.fg), bg = hex(p.bg);
    if (p.bgAlpha > 0) R.clear(buf, bg.r, bg.g, bg.b, Math.round(255 * clamp(p.bgAlpha, 0, 1)));
    var a = clamp(p.alpha, 0, 1);
    var s = Math.max(2, p.scale);

    if (p.type === "checkerboard") {
      for (var y = 0; y < size; y += s) {
        for (var x = 0; x < size; x += s) {
          var on = ((Math.floor(x / s) + Math.floor(y / s)) % 2) === 0;
          if (on) R.fillRect(buf, x, y, s, s, fg.r, fg.g, fg.b, a);
        }
      }
    } else if (p.type === "dots") {
      var r = Math.max(0.6, (s / 2) * clamp(p.density / 100, 0.08, 1));
      var rnd = U.rng(p.seed);
      for (var gy = -s; gy < size + s; gy += s) {
        for (var gx = -s; gx < size + s; gx += s) {
          var jx = (rnd() - 0.5) * s * (p.jitter / 100);
          var jy = (rnd() - 0.5) * s * (p.jitter / 100);
          (function (cx, cy) {
            drawWrapped(buf, function (ox, oy) { R.fillCircle(buf, cx + ox, cy + oy, r, fg.r, fg.g, fg.b, a); }, p);
          })(gx + s / 2 + jx, gy + s / 2 + jy);
        }
      }
    } else if (p.type === "waves") {
      var amp = s * 0.6 * clamp(p.density / 100, 0.1, 1.4);
      var period = Math.max(8, s * 2);
      for (var wy = -period; wy < size + period; wy += period) {
        var pts = [];
        for (var wx = 0; wx <= size; wx += 2) {
          pts.push([wx, wy + Math.sin((wx / period) * Math.PI * 2) * amp]);
        }
        R.strokePolyline(buf, pts, Math.max(1, p.thickness), fg.r, fg.g, fg.b, a);
      }
    } else if (p.type === "grid") {
      for (var gx2 = 0; gx2 <= size; gx2 += s) R.fillRect(buf, gx2 - p.thickness / 2, 0, Math.max(1, p.thickness), size, fg.r, fg.g, fg.b, a);
      for (var gy2 = 0; gy2 <= size; gy2 += s) R.fillRect(buf, 0, gy2 - p.thickness / 2, size, Math.max(1, p.thickness), fg.r, fg.g, fg.b, a);
    } else if (p.type === "lines") {
      var rad = U.deg2rad(p.angle);
      var diag = size * 1.5;
      var stepX = Math.cos(rad + Math.PI / 2) * s, stepY = Math.sin(rad + Math.PI / 2) * s;
      var dx = Math.cos(rad) * diag, dy = Math.sin(rad) * diag;
      for (var k = -size; k <= size * 2; k += 1) {
        var ox2 = stepX * k, oy2 = stepY * k;
        if (ox2 < -size || oy2 < -size || ox2 > size * 2 || oy2 > size * 2) continue;
        R.strokeLine(buf, ox2 - dx, oy2 - dy, ox2 + dx, oy2 + dy, Math.max(1, p.thickness), fg.r, fg.g, fg.b, a);
      }
    } else if (p.type === "halftone") {
      var cell = Math.max(4, s);
      var rad2 = U.deg2rad(p.angle || 45);
      var dotScale = clamp(p.density / 100, 0.05, 1.2);
      for (var hy = -cell; hy < size + cell; hy += cell) {
        for (var hx = -cell; hx < size + cell; hx += cell) {
          var rx = hx * Math.cos(rad2) - hy * Math.sin(rad2);
          var ry = hx * Math.sin(rad2) + hy * Math.cos(rad2);
          var rr = (cell / 2) * dotScale * (0.35 + 0.65 * (1 - Math.abs(ry / (size / 2))));
          (function (cx2, cy2, rad3) {
            drawWrapped(buf, function (ox3, oy3) { R.fillCircle(buf, cx2 + ox3, cy2 + oy3, Math.max(0.4, rad3), fg.r, fg.g, fg.b, a); }, p);
          })(hx, hy, rr);
        }
      }
    } else if (p.type === "geometric") {
      var t = Math.max(8, s);
      for (var yy = -t; yy < size + t; yy += t) {
        for (var xx = -t; xx < size + t; xx += t) {
          var flip = (Math.floor(xx / t) + Math.floor(yy / t)) % 2 === 0;
          var poly = flip ? [[xx, yy], [xx + t, yy], [xx, yy + t]] : [[xx + t, yy], [xx + t, yy + t], [xx, yy + t]];
          R.fillPolygon(buf, poly, fg.r, fg.g, fg.b, a * 0.85);
        }
      }
    } else if (p.type === "organic") {
      var n = R.noise2D(p.seed);
      var freq = 3.2 / Math.max(0.35, s / 32);
      var thr = clamp(p.density / 100, 0.1, 0.9);
      for (var oy = 0; oy < size; oy++) {
        for (var ox = 0; ox < size; ox++) {
          var v = R.fbm(n, (ox / size) * freq * 4, (oy / size) * freq * 4, 4, 2, 0.55);
          if (v > thr) R.blend(buf, ox, oy, fg.r, fg.g, fg.b, a * clamp((v - thr) * 6, 0, 1));
        }
      }
    } else { /* texture-like: fine grain field */
      var n2 = R.noise2D(p.seed + 3);
      for (var ty = 0; ty < size; ty++) {
        for (var tx = 0; tx < size; tx++) {
          var v2 = R.fbm(n2, (tx / size) * s * 0.9, (ty / size) * s * 0.9, 5, 2.1, 0.55);
          R.blend(buf, tx, ty, fg.r, fg.g, fg.b, a * clamp((v2 - 0.42) * 2.4, 0, 1));
        }
      }
    }

    return buf;
  }

  function hex(h) {
    var s = String(h || "").replace("#", "");
    if (s.length === 3) s = s[0] + s[0] + s[1] + s[1] + s[2] + s[2];
    if (!/^[0-9a-fA-F]{6}$/.test(s)) return { r: 255, g: 255, b: 255 };
    return { r: parseInt(s.slice(0, 2), 16), g: parseInt(s.slice(2, 4), 16), b: parseInt(s.slice(4, 6), 16) };
  }

  return { TYPES: TYPES, DEFAULTS: DEFAULTS, param: param, generate: generate };
});
