/* ARTISAN — vector geometry: shape path builders, SVG document writer and a
   small path parser so generated vectors can also be previewed on the canvas. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(require("../core/util.js"));
  else { root.ARTISAN = root.ARTISAN || {}; root.ARTISAN.svg = factory(root.ARTISAN.util); }
})(typeof globalThis !== "undefined" ? globalThis : this, function (U) {
  "use strict";

  function r2(n) { return Math.round(n * 100) / 100; }

  function pathFromPoints(pts, close) {
    if (!pts.length) return "";
    var d = "M" + r2(pts[0][0]) + " " + r2(pts[0][1]);
    for (var i = 1; i < pts.length; i++) d += "L" + r2(pts[i][0]) + " " + r2(pts[i][1]);
    return d + (close === false ? "" : "Z");
  }

  function polygon(cx, cy, radius, sides, rotationDeg) {
    var pts = [], rot = U.deg2rad(rotationDeg == null ? -90 : rotationDeg);
    for (var i = 0; i < sides; i++) {
      var a = rot + (i / sides) * Math.PI * 2;
      pts.push([cx + Math.cos(a) * radius, cy + Math.sin(a) * radius]);
    }
    return pathFromPoints(pts);
  }

  function star(cx, cy, radius, points, innerRatio, rotationDeg) {
    var pts = [], rot = U.deg2rad(rotationDeg == null ? -90 : rotationDeg);
    innerRatio = innerRatio == null ? 0.45 : innerRatio;
    for (var i = 0; i < points * 2; i++) {
      var rr = i % 2 === 0 ? radius : radius * innerRatio;
      var a = rot + (i / (points * 2)) * Math.PI * 2;
      pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]);
    }
    return pathFromPoints(pts);
  }

  function burst(cx, cy, radius, spikes, jitter, seed) {
    var rnd = U.rng(seed || 7), pts = [];
    for (var i = 0; i < spikes * 2; i++) {
      var base = i % 2 === 0 ? radius : radius * 0.55;
      var rr = base * (1 + (rnd() - 0.5) * (jitter == null ? 0.3 : jitter));
      var a = (i / (spikes * 2)) * Math.PI * 2;
      pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]);
    }
    return pathFromPoints(pts);
  }

  function blob(cx, cy, radius, complexity, seed, irregular) {
    var rnd = U.rng(seed || 3), harmonics = [];
    var n = Math.max(2, Math.round(complexity || 4));
    for (var h = 0; h < n; h++) {
      harmonics.push({ freq: h + 2, amp: (rnd() - 0.5) * (irregular == null ? 0.22 : irregular) / (h + 1), phase: rnd() * Math.PI * 2 });
    }
    var pts = [], steps = 96;
    for (var s = 0; s < steps; s++) {
      var a = (s / steps) * Math.PI * 2, f = 1;
      for (var k = 0; k < harmonics.length; k++) f += Math.sin(a * harmonics[k].freq + harmonics[k].phase) * harmonics[k].amp;
      pts.push([cx + Math.cos(a) * radius * f, cy + Math.sin(a) * radius * f]);
    }
    return pathFromPoints(pts);
  }

  function wave(x, y, width, amplitude, cycles, thickness) {
    var pts = [], steps = 64;
    for (var i = 0; i <= steps; i++) {
      var t = i / steps;
      pts.push([x + t * width, y + Math.sin(t * Math.PI * 2 * (cycles || 2)) * (amplitude || 20)]);
    }
    return { d: pathFromPoints(pts, false), thickness: thickness || 4 };
  }

  function squiggle(x, y, width, amplitude, cycles, seed) {
    var rnd = U.rng(seed || 11), pts = [], steps = 80, phase = rnd() * 6;
    for (var i = 0; i <= steps; i++) {
      var t = i / steps;
      var yy = y + Math.sin(t * Math.PI * 2 * (cycles || 3) + phase) * amplitude
        + Math.sin(t * Math.PI * 2 * ((cycles || 3) * 2.7) + phase * 2) * amplitude * 0.35;
      pts.push([x + t * width, yy]);
    }
    return pathFromPoints(pts, false);
  }

  function arc(cx, cy, radius, startDeg, endDeg, thickness) {
    var a0 = U.deg2rad(startDeg), a1 = U.deg2rad(endDeg);
    var x0 = cx + Math.cos(a0) * radius, y0 = cy + Math.sin(a0) * radius;
    var x1 = cx + Math.cos(a1) * radius, y1 = cy + Math.sin(a1) * radius;
    var large = Math.abs(endDeg - startDeg) > 180 ? 1 : 0;
    return { d: "M" + r2(x0) + " " + r2(y0) + "A" + r2(radius) + " " + r2(radius) + " 0 " + large + " 1 " + r2(x1) + " " + r2(y1),
      thickness: thickness || 4 };
  }

  function roundedRect(x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    return "M" + r2(x + r) + " " + r2(y) +
      "H" + r2(x + w - r) + "A" + r2(r) + " " + r2(r) + " 0 0 1 " + r2(x + w) + " " + r2(y + r) +
      "V" + r2(y + h - r) + "A" + r2(r) + " " + r2(r) + " 0 0 1 " + r2(x + w - r) + " " + r2(y + h) +
      "H" + r2(x + r) + "A" + r2(r) + " " + r2(r) + " 0 0 1 " + r2(x) + " " + r2(y + h - r) +
      "V" + r2(y + r) + "A" + r2(r) + " " + r2(r) + " 0 0 1 " + r2(x + r) + " " + r2(y) + "Z";
  }

  function gridLines(w, h, step, offsetX, offsetY) {
    var d = "";
    for (var x = (offsetX || 0) % step; x <= w; x += step) d += "M" + r2(x) + " 0V" + r2(h);
    for (var y = (offsetY || 0) % step; y <= h; y += step) d += "M0 " + r2(y) + "H" + r2(w);
    return d;
  }

  function dots(w, h, step, radius) {
    var d = "";
    for (var y = step / 2; y < h; y += step) for (var x = step / 2; x < w; x += step) {
      d += "M" + r2(x - radius) + " " + r2(y) + "a" + r2(radius) + " " + r2(radius) + " 0 1 0 " + r2(radius * 2) + " 0" +
        "a" + r2(radius) + " " + r2(radius) + " 0 1 0 " + r2(-radius * 2) + " 0";
    }
    return d;
  }

  /* minimal path parser: M L H V C Q Z, absolute and relative */
  function parsePath(d) {
    var out = [], tokens = String(d).match(/[MmLlHhVvCcQqZz]|-?\d*\.?\d+(?:e[-+]?\d+)?/gi) || [];
    var i = 0, cmd = null, cx = 0, cy = 0, sx = 0, sy = 0;
    function num() { return parseFloat(tokens[i++]); }
    while (i < tokens.length) {
      if (/[a-z]/i.test(tokens[i])) cmd = tokens[i++];
      if (!cmd) break;
      var rel = cmd === cmd.toLowerCase(), C = cmd.toUpperCase();
      if (C === "M") {
        cx = num() + (rel ? cx : 0); cy = num() + (rel ? cy : 0);
        sx = cx; sy = cy; out.push([cx, cy]); cmd = rel ? "l" : "L";
      } else if (C === "L") {
        cx = num() + (rel ? cx : 0); cy = num() + (rel ? cy : 0); out.push([cx, cy]);
      } else if (C === "H") {
        cx = num() + (rel ? cx : 0); out.push([cx, cy]);
      } else if (C === "V") {
        cy = num() + (rel ? cy : 0); out.push([cx, cy]);
      } else if (C === "C") {
        var x1 = num() + (rel ? cx : 0), y1 = num() + (rel ? cy : 0);
        var x2 = num() + (rel ? cx : 0), y2 = num() + (rel ? cy : 0);
        var x3 = num() + (rel ? cx : 0), y3 = num() + (rel ? cy : 0);
        for (var t = 1; t <= 8; t++) {
          var tt = t / 8, mt = 1 - tt;
          out.push([mt * mt * mt * cx + 3 * mt * mt * tt * x1 + 3 * mt * tt * tt * x2 + tt * tt * tt * x3,
            mt * mt * mt * cy + 3 * mt * mt * tt * y1 + 3 * mt * tt * tt * y2 + tt * tt * tt * y3]);
        }
        cx = x3; cy = y3;
      } else if (C === "Q") {
        var qx = num() + (rel ? cx : 0), qy = num() + (rel ? cy : 0);
        var ex = num() + (rel ? cx : 0), ey = num() + (rel ? cy : 0);
        for (var t2 = 1; t2 <= 8; t2++) {
          var u = t2 / 8, mu = 1 - u;
          out.push([mu * mu * cx + 2 * mu * u * qx + u * u * ex, mu * mu * cy + 2 * mu * u * qy + u * u * ey]);
        }
        cx = ex; cy = ey;
      } else if (C === "Z") {
        /* closing is implicit: the point list is a closed ring, no duplicate */
        cx = sx; cy = sy;
      } else { i++; }
    }
    return out;
  }

  function doc(w, h, body) {
    return '<?xml version="1.0" encoding="UTF-8"?>\n' +
      '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + " " + h + '">\n' +
      body + "\n</svg>\n";
  }

  function pathElement(d, fill, stroke, strokeWidth, opacity) {
    return '<path d="' + d + '" fill="' + (fill || "none") + '"' +
      (stroke ? ' stroke="' + stroke + '" stroke-width="' + (strokeWidth || 1) + '"' : "") +
      (opacity != null ? ' opacity="' + opacity + '"' : "") + "/>";
  }

  return { pathFromPoints: pathFromPoints, polygon: polygon, star: star, burst: burst, blob: blob,
    wave: wave, squiggle: squiggle, arc: arc, roundedRect: roundedRect, gridLines: gridLines,
    dots: dots, parsePath: parsePath, doc: doc, pathElement: pathElement };
});
