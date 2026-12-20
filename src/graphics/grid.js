/* ARTISAN — grid and composition engine.
   Every grid system returns plain line segments plus the spec that produced
   them, so the same numbers drive the preview, a Photoshop guide set and an
   exported preset. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(require("./raster.js"), require("../core/util.js"));
  else { root.ARTISAN = root.ARTISAN || {}; root.ARTISAN.grid = factory(root.ARTISAN.raster, root.ARTISAN.util); }
})(typeof globalThis !== "undefined" ? globalThis : this, function (R, U) {
  "use strict";

  var UNITS = { px: 1, mm: 3.7795275591, cm: 37.795275591, in: 96, pct: 0 };

  var SYSTEMS = [
    { id: "thirds", ar: "الأثلاث", needs: [] },
    { id: "golden", ar: "النسبة الذهبية", needs: [] },
    { id: "spiral", ar: "الحلزون الذهبي", needs: [] },
    { id: "columns", ar: "أعمدة", needs: ["columns", "gutter", "margin"] },
    { id: "modular", ar: "شبكة معيارية", needs: ["columns", "rows", "gutter", "margin"] },
    { id: "baseline", ar: "شبكة سطر أساسي", needs: ["baseline"] },
    { id: "manuscript", ar: "مخطوطة", needs: ["columns", "margin"] },
    { id: "asymmetric", ar: "تحريرية غير متماثلة", needs: ["columns", "gutter", "margin"] },
    { id: "swiss", ar: "سويسرية", needs: ["columns", "gutter", "margin"] },
    { id: "poster", ar: "بوستر", needs: ["columns", "rows", "margin"] },
    { id: "social", ar: "سوشيال", needs: ["margin"] },
    { id: "radial", ar: "شعاعية", needs: ["columns"] },
    { id: "diagonal", ar: "قطرية", needs: [] },
    { id: "isometric", ar: "أيزومترية", needs: ["columns"] }
  ];

  var DEFAULTS = {
    system: "columns", width: 1600, height: 1200, unit: "px",
    columns: 12, rows: 6, gutter: 24, margin: 64, baseline: 32, angle: 45
  };

  function toPx(value, unit, total) {
    if (unit === "pct") return (value / 100) * total;
    return value * (UNITS[unit] || 1);
  }

  function param(o) {
    var p = {};
    Object.keys(DEFAULTS).forEach(function (k) { p[k] = o && o[k] != null ? o[k] : DEFAULTS[k]; });
    p.width = Math.max(16, Math.round(p.width));
    p.height = Math.max(16, Math.round(p.height));
    return p;
  }

  function columnSpans(p) {
    var m = p.margin, g = p.gutter, inner = p.width - m * 2;
    var cols = Math.max(1, Math.round(p.columns));
    var w = (inner - g * (cols - 1)) / cols;
    var out = [];
    for (var i = 0; i < cols; i++) out.push({ x: m + i * (w + g), w: Math.max(1, w) });
    return out;
  }

  function build(input) {
    var p = param(input);
    var W = p.width, H = p.height, lines = [], circles = [];
    var m = p.margin, g = p.gutter;

    switch (p.system) {
      case "thirds":
        [1 / 3, 2 / 3].forEach(function (t) {
          lines.push([W * t, 0, W * t, H], [0, H * t, W, H * t]);
        });
        break;
      case "golden": {
        var phi = 0.618;
        [phi, 1 - phi].forEach(function (t) {
          lines.push([W * t, 0, W * t, H], [0, H * t, W, H * t]);
        });
        lines.push([0, 0, W * phi, H * phi], [W, 0, W * (1 - phi), H * phi]);
        break;
      }
      case "spiral": {
        var x = 0, y = 0, w = W, h = H, phi2 = 0.618;
        for (var s = 0; s < 7; s++) {
          var side = s % 4;
          if (side === 0) { lines.push([x + w * phi2, y, x + w * phi2, y + h]); x += w * phi2; w *= 1 - phi2; }
          else if (side === 1) { lines.push([x, y + h * phi2, x + w, y + h * phi2]); y += h * phi2; h *= 1 - phi2; }
          else if (side === 2) { lines.push([x + w * phi2, y, x + w * phi2, y + h]); w *= phi2; }
          else { lines.push([x, y + h * phi2, x + w, y + h * phi2]); h *= phi2; }
          circles.push({ x: x + w / 2, y: y + h / 2, r: Math.min(w, h) / 2 });
        }
        break;
      }
      case "columns": case "swiss": case "asymmetric": {
        var cols = columnSpans(p);
        cols.forEach(function (c) { lines.push([c.x, m, c.x, H - m], [c.x + c.w, m, c.x + c.w, H - m]); });
        if (p.system === "asymmetric") {
          lines.push([0, m * 1.5, W, m * 1.5]);
          lines.push([W * 0.66, m, W * 0.66, H - m]);
        }
        break;
      }
      case "modular": case "poster": {
        var cs = columnSpans(p);
        var rows = Math.max(1, Math.round(p.rows));
        var rowH = (H - m * 2 - g * (rows - 1)) / rows;
        cs.forEach(function (c) { lines.push([c.x, m, c.x, H - m], [c.x + c.w, m, c.x + c.w, H - m]); });
        for (var r = 0; r < rows; r++) {
          var y = m + r * (rowH + g);
          lines.push([m, y, W - m, y], [m, y + rowH, W - m, y + rowH]);
        }
        break;
      }
      case "baseline": {
        var step = Math.max(4, Math.round(p.baseline));
        for (var by = step; by < H; by += step) lines.push([0, by, W, by]);
        break;
      }
      case "manuscript": {
        var mcols = columnSpans(p);
        mcols.forEach(function (c) { lines.push([c.x, m, c.x, H - m]); });
        lines.push([W - m, m, W - m, H - m], [m, m, m, H - m]);
        break;
      }
      case "social": {
        var safe = Math.round(W * 0.06);
        lines.push([safe, safe, W - safe, safe], [W - safe, safe, W - safe, H - safe],
          [W - safe, H - safe, safe, H - safe], [safe, H - safe, safe, safe]);
        lines.push([W / 2, 0, W / 2, H], [0, H / 2, W, H / 2]);
        break;
      }
      case "radial": {
        var n = Math.max(3, Math.round(p.columns));
        var cx = W / 2, cy = H / 2, rad = Math.min(W, H) / 2;
        for (var i = 0; i < n; i++) {
          var a = (i / n) * Math.PI * 2;
          lines.push([cx, cy, cx + Math.cos(a) * rad, cy + Math.sin(a) * rad]);
        }
        circles.push({ x: cx, y: cy, r: rad * 0.33 }, { x: cx, y: cy, r: rad * 0.66 });
        break;
      }
      case "diagonal": {
        lines.push([0, 0, W, H], [W, 0, 0, H]);
        var diag = Math.sqrt(W * W + H * H), a2 = U.deg2rad(p.angle);
        for (var k = -4; k <= 4; k++) {
          var off = (k * diag) / 10;
          lines.push([off, 0, off + W * Math.tan(a2), H]);
        }
        break;
      }
      case "isometric": {
        var step2 = Math.max(8, Math.round((W - m * 2) / Math.max(2, p.columns)));
        for (var x2 = -H; x2 < W + H; x2 += step2) {
          lines.push([x2, 0, x2 + H * 0.577, H]);
          lines.push([x2, 0, x2 - H * 0.577, H]);
        }
        break;
      }
      default: break;
    }

    return { spec: p, lines: lines, circles: circles,
      margins: [[m, m], [W - m, m], [W - m, H - m], [m, H - m]] };
  }

  /* render the grid to an RGBA layer ready to drop on the document */
  function toBuffer(result, opts) {
    opts = opts || {};
    var p = result.spec;
    var b = R.buffer(p.width, p.height);
    var col = opts.color || "#78c8ff";
    var rgb = { r: parseInt(col.slice(1, 3), 16), g: parseInt(col.slice(3, 5), 16), b: parseInt(col.slice(5, 7), 16) };
    var a = (opts.opacity == null ? 80 : opts.opacity) / 100;
    var thick = opts.thickness || 1;
    result.lines.forEach(function (l) { R.strokeLine(b, l[0], l[1], l[2], l[3], thick, rgb.r, rgb.g, rgb.b, a); });
    (result.circles || []).forEach(function (c) {
      var steps = 96;
      for (var i = 0; i <= steps; i++) {
        var t0 = (i / steps) * Math.PI * 2, t1 = ((i + 1) / steps) * Math.PI * 2;
        R.strokeLine(b, c.x + Math.cos(t0) * c.r, c.y + Math.sin(t0) * c.r,
          c.x + Math.cos(t1) * c.r, c.y + Math.sin(t1) * c.r, thick, rgb.r, rgb.g, rgb.b, a * 0.7);
      }
    });
    if (opts.margins !== false) {
      var m = p.margin;
      R.strokeLine(b, m, m, p.width - m, m, thick, 255, 190, 90, a * 0.9);
      R.strokeLine(b, p.width - m, m, p.width - m, p.height - m, thick, 255, 190, 90, a * 0.9);
      R.strokeLine(b, p.width - m, p.height - m, m, p.height - m, thick, 255, 190, 90, a * 0.9);
      R.strokeLine(b, m, p.height - m, m, m, thick, 255, 190, 90, a * 0.9);
    }
    return b;
  }

  function guideList(result) {
    var out = [];
    result.lines.forEach(function (l) {
      if (Math.abs(l[0] - l[2]) < 0.5) out.push({ orientation: "vertical", position: Math.round(l[0]) });
      else if (Math.abs(l[1] - l[3]) < 0.5) out.push({ orientation: "horizontal", position: Math.round(l[1]) });
    });
    var seen = {}, unique = [];
    out.forEach(function (g) {
      var k = g.orientation + ":" + g.position;
      if (!seen[k]) { seen[k] = 1; unique.push(g); }
    });
    return unique;
  }

  function toJson(result) {
    return JSON.stringify({ format: "artisan-grid", version: 1, spec: result.spec }, null, 2);
  }

  return { UNITS: UNITS, SYSTEMS: SYSTEMS, DEFAULTS: DEFAULTS, build: build, toBuffer: toBuffer,
    guideList: guideList, toJson: toJson, toPx: toPx };
});
