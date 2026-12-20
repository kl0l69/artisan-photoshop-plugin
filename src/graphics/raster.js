/* ARTISAN — software raster engine. Everything ARTISAN generates is drawn here,
   so the same pixels are produced in the panel preview and in the file placed
   into Photoshop. No canvas, no GPU, no network. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(require("../core/util.js"));
  else { root.ARTISAN = root.ARTISAN || {}; root.ARTISAN.raster = factory(root.ARTISAN.util); }
})(typeof globalThis !== "undefined" ? globalThis : this, function (U) {
  "use strict";
  var clamp = U.clamp, lerp = U.lerp;

  function buffer(w, h) {
    w = Math.max(1, Math.round(w)); h = Math.max(1, Math.round(h));
    return { w: w, h: h, data: new Uint8ClampedArray(w * h * 4) };
  }
  function cloneBuffer(b) {
    var o = buffer(b.w, b.h); o.data.set(b.data); return o;
  }
  function idx(b, x, y) { return (y * b.w + x) * 4; }

  function clear(b, r, g, bl, a) {
    var d = b.data;
    for (var i = 0; i < d.length; i += 4) { d[i] = r; d[i + 1] = g; d[i + 2] = bl; d[i + 3] = a == null ? 255 : a; }
    return b;
  }

  /* src-over composite of one pixel, straight (non premultiplied) alpha */
  function blend(b, x, y, r, g, bl, a) {
    x = x | 0; y = y | 0;
    if (x < 0 || y < 0 || x >= b.w || y >= b.h || a <= 0) return;
    if (a > 1) a = 1;
    var i = idx(b, x, y), d = b.data;
    var da = d[i + 3] / 255;
    var oa = a + da * (1 - a);
    if (oa <= 0) { d[i + 3] = 0; return; }
    d[i] = (r * a + d[i] * da * (1 - a)) / oa;
    d[i + 1] = (g * a + d[i + 1] * da * (1 - a)) / oa;
    d[i + 2] = (bl * a + d[i + 2] * da * (1 - a)) / oa;
    d[i + 3] = oa * 255;
  }

  function fillRect(b, x, y, w, h, r, g, bl, a) {
    var x0 = Math.max(0, Math.round(x)), y0 = Math.max(0, Math.round(y));
    var x1 = Math.min(b.w, Math.round(x + w)), y1 = Math.min(b.h, Math.round(y + h));
    for (var yy = y0; yy < y1; yy++) for (var xx = x0; xx < x1; xx++) blend(b, xx, yy, r, g, bl, a == null ? 1 : a);
  }

  /* anti-aliased disc */
  function fillCircle(b, cx, cy, radius, r, g, bl, a) {
    a = a == null ? 1 : a;
    var x0 = Math.max(0, Math.floor(cx - radius - 1)), x1 = Math.min(b.w - 1, Math.ceil(cx + radius + 1));
    var y0 = Math.max(0, Math.floor(cy - radius - 1)), y1 = Math.min(b.h - 1, Math.ceil(cy + radius + 1));
    for (var y = y0; y <= y1; y++) {
      for (var x = x0; x <= x1; x++) {
        var dx = x + 0.5 - cx, dy = y + 0.5 - cy;
        var d = Math.sqrt(dx * dx + dy * dy);
        var cov = clamp(radius + 0.5 - d, 0, 1);
        if (cov > 0) blend(b, x, y, r, g, bl, a * cov);
      }
    }
  }

  function fillEllipse(b, cx, cy, rx, ry, rot, r, g, bl, a) {
    a = a == null ? 1 : a;
    rot = rot || 0;
    var cos = Math.cos(-rot), sin = Math.sin(-rot);
    var rad = Math.max(rx, ry) + 1;
    var x0 = Math.max(0, Math.floor(cx - rad)), x1 = Math.min(b.w - 1, Math.ceil(cx + rad));
    var y0 = Math.max(0, Math.floor(cy - rad)), y1 = Math.min(b.h - 1, Math.ceil(cy + rad));
    for (var y = y0; y <= y1; y++) {
      for (var x = x0; x <= x1; x++) {
        var dx = x + 0.5 - cx, dy = y + 0.5 - cy;
        var px = dx * cos - dy * sin, py = dx * sin + dy * cos;
        var q = Math.sqrt((px * px) / (rx * rx) + (py * py) / (ry * ry));
        var cov = clamp((1 - q) * Math.min(rx, ry) + 0.5, 0, 1);
        if (cov > 0) blend(b, x, y, r, g, bl, a * cov);
      }
    }
  }

  /* anti-aliased thick line with round caps */
  function strokeLine(b, x1, y1, x2, y2, width, r, g, bl, a) {
    a = a == null ? 1 : a;
    var hw = width / 2;
    var minx = Math.max(0, Math.floor(Math.min(x1, x2) - hw - 1)), maxx = Math.min(b.w - 1, Math.ceil(Math.max(x1, x2) + hw + 1));
    var miny = Math.max(0, Math.floor(Math.min(y1, y2) - hw - 1)), maxy = Math.min(b.h - 1, Math.ceil(Math.max(y1, y2) + hw + 1));
    var vx = x2 - x1, vy = y2 - y1;
    var len2 = vx * vx + vy * vy || 1e-6;
    for (var y = miny; y <= maxy; y++) {
      for (var x = minx; x <= maxx; x++) {
        var px = x + 0.5 - x1, py = y + 0.5 - y1;
        var t = clamp((px * vx + py * vy) / len2, 0, 1);
        var dx = px - vx * t, dy = py - vy * t;
        var d = Math.sqrt(dx * dx + dy * dy);
        var cov = clamp(hw + 0.5 - d, 0, 1);
        if (cov > 0) blend(b, x, y, r, g, bl, a * cov);
      }
    }
  }

  /* polygon fill with 4x vertical supersampling + horizontal coverage */
  function fillPolygon(b, pts, r, g, bl, a) {
    a = a == null ? 1 : a;
    if (!pts || pts.length < 3) return;
    var minY = Infinity, maxY = -Infinity, minX = Infinity, maxX = -Infinity;
    pts.forEach(function (p) { minY = Math.min(minY, p[1]); maxY = Math.max(maxY, p[1]); minX = Math.min(minX, p[0]); maxX = Math.max(maxX, p[0]); });
    minY = Math.max(0, Math.floor(minY)); maxY = Math.min(b.h - 1, Math.ceil(maxY));
    minX = Math.max(0, Math.floor(minX) - 1); maxX = Math.min(b.w - 1, Math.ceil(maxX) + 1);
    if (maxX < minX || maxY < minY) return;
    var SS = 4;
    var cov = new Float32Array(Math.max(1, maxX - minX + 1));
    for (var y = minY; y <= maxY; y++) {
      cov.fill(0);
      for (var s = 0; s < SS; s++) {
        var sy = y + (s + 0.5) / SS;
        var xs = [];
        for (var i = 0; i < pts.length; i++) {
          var p1 = pts[i], p2 = pts[(i + 1) % pts.length];
          if ((p1[1] <= sy && p2[1] > sy) || (p2[1] <= sy && p1[1] > sy)) {
            xs.push(p1[0] + ((sy - p1[1]) / (p2[1] - p1[1])) * (p2[0] - p1[0]));
          }
        }
        xs.sort(function (m, n) { return m - n; });
        for (var k = 0; k + 1 < xs.length; k += 2) {
          var xa = Math.max(minX, xs[k]), xb = Math.min(maxX + 1, xs[k + 1]);
          if (xb <= xa) continue;
          var ia = Math.floor(xa), ib = Math.floor(xb);
          for (var xi = ia; xi <= ib; xi++) {
            var l = Math.max(xa, xi), rr = Math.min(xb, xi + 1);
            if (rr > l) cov[xi - minX] += (rr - l) / SS;
          }
        }
      }
      for (var xx = minX; xx <= maxX; xx++) {
        var c = cov[xx - minX];
        if (c > 0) blend(b, xx, y, r, g, bl, a * clamp(c, 0, 1));
      }
    }
  }

  function strokePolyline(b, pts, width, r, g, bl, a, closed) {
    for (var i = 0; i + 1 < pts.length; i++) strokeLine(b, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], width, r, g, bl, a);
    if (closed && pts.length > 2) {
      var last = pts[pts.length - 1];
      strokeLine(b, last[0], last[1], pts[0][0], pts[0][1], width, r, g, bl, a);
    }
  }

  function linearGradient(b, x1, y1, x2, y2, stops, alpha) {
    alpha = alpha == null ? 1 : alpha;
    var vx = x2 - x1, vy = y2 - y1, len2 = vx * vx + vy * vy || 1e-6;
    for (var y = 0; y < b.h; y++) {
      for (var x = 0; x < b.w; x++) {
        var t = clamp(((x - x1) * vx + (y - y1) * vy) / len2, 0, 1);
        var c = sampleStops(stops, t);
        blend(b, x, y, c[0], c[1], c[2], alpha * (c[3] == null ? 1 : c[3]));
      }
    }
  }

  function radialGradient(b, cx, cy, radius, stops, alpha) {
    alpha = alpha == null ? 1 : alpha;
    for (var y = 0; y < b.h; y++) {
      for (var x = 0; x < b.w; x++) {
        var dx = x - cx, dy = y - cy;
        var t = clamp(Math.sqrt(dx * dx + dy * dy) / (radius || 1), 0, 1);
        var c = sampleStops(stops, t);
        blend(b, x, y, c[0], c[1], c[2], alpha * (c[3] == null ? 1 : c[3]));
      }
    }
  }

  function sampleStops(stops, t) {
    if (t <= stops[0][0]) return stops[0].slice(1);
    for (var i = 1; i < stops.length; i++) {
      if (t <= stops[i][0]) {
        var a = stops[i - 1], c = stops[i];
        var f = (t - a[0]) / Math.max(1e-6, c[0] - a[0]);
        return [lerp(a[1], c[1], f), lerp(a[2], c[2], f), lerp(a[3], c[3], f), lerp(a[4] == null ? 1 : a[4], c[4] == null ? 1 : c[4], f)];
      }
    }
    var l = stops[stops.length - 1];
    return [l[1], l[2], l[3], l[4] == null ? 1 : l[4]];
  }

  /* separable box blur on premultiplied alpha; repeated 3x ~ gaussian */
  function boxBlur(b, radius, passes) {
    radius = Math.round(radius);
    if (radius < 1) return b;
    passes = passes || 3;
    var w = b.w, h = b.h, d = b.data;
    var tmp = new Float32Array(w * h * 4);
    var src = new Float32Array(w * h * 4);
    for (var i = 0; i < w * h; i++) {
      var al = d[i * 4 + 3] / 255;
      src[i * 4] = d[i * 4] * al; src[i * 4 + 1] = d[i * 4 + 1] * al;
      src[i * 4 + 2] = d[i * 4 + 2] * al; src[i * 4 + 3] = d[i * 4 + 3];
    }
    for (var p = 0; p < passes; p++) {
      blurAxis(src, tmp, w, h, radius, true);
      blurAxis(tmp, src, w, h, radius, false);
    }
    for (var j = 0; j < w * h; j++) {
      var a = src[j * 4 + 3];
      if (a > 0.5) {
        d[j * 4] = src[j * 4] / (a / 255);
        d[j * 4 + 1] = src[j * 4 + 1] / (a / 255);
        d[j * 4 + 2] = src[j * 4 + 2] / (a / 255);
        d[j * 4 + 3] = a;
      } else { d[j * 4] = 0; d[j * 4 + 1] = 0; d[j * 4 + 2] = 0; d[j * 4 + 3] = 0; }
    }
    return b;
  }

  function blurAxis(src, dst, w, h, radius, horizontal) {
    var len = horizontal ? w : h, lines = horizontal ? h : w;
    var norm = 1 / (radius * 2 + 1);
    for (var l = 0; l < lines; l++) {
      var acc0 = 0, acc1 = 0, acc2 = 0, acc3 = 0;
      for (var k = -radius; k <= radius; k++) {
        var q = clamp(k, 0, len - 1);
        var o = horizontal ? (l * w + q) * 4 : (q * w + l) * 4;
        acc0 += src[o]; acc1 += src[o + 1]; acc2 += src[o + 2]; acc3 += src[o + 3];
      }
      for (var i = 0; i < len; i++) {
        var di = horizontal ? (l * w + i) * 4 : (i * w + l) * 4;
        dst[di] = acc0 * norm; dst[di + 1] = acc1 * norm;
        dst[di + 2] = acc2 * norm; dst[di + 3] = acc3 * norm;
        var addIdx = i + radius + 1, remIdx = i - radius;
        var ao = horizontal ? (l * w + clamp(addIdx, 0, len - 1)) * 4 : (clamp(addIdx, 0, len - 1) * w + l) * 4;
        var ro = horizontal ? (l * w + clamp(remIdx, 0, len - 1)) * 4 : (clamp(remIdx, 0, len - 1) * w + l) * 4;
        acc0 += src[ao] - src[ro]; acc1 += src[ao + 1] - src[ro + 1];
        acc2 += src[ao + 2] - src[ro + 2]; acc3 += src[ao + 3] - src[ro + 3];
      }
    }
  }

  /* value noise + fbm, seeded */
  function noise2D(seed) {
    var perm = new Uint8Array(512);
    var r = U.rng(seed);
    var p = [];
    for (var i = 0; i < 256; i++) p.push(i);
    for (var j = 255; j > 0; j--) { var k = Math.floor(r() * (j + 1)); var t = p[j]; p[j] = p[k]; p[k] = t; }
    for (var m = 0; m < 512; m++) perm[m] = p[m & 255];
    function grad(ix, iy) { return perm[(perm[ix & 255] + (iy & 255)) & 511] / 255; }
    return function (x, y) {
      var x0 = Math.floor(x), y0 = Math.floor(y);
      var fx = U.smoothstep(x - x0), fy = U.smoothstep(y - y0);
      var a = grad(x0, y0), b = grad(x0 + 1, y0), c = grad(x0, y0 + 1), d = grad(x0 + 1, y0 + 1);
      return lerp(lerp(a, b, fx), lerp(c, d, fx), fy);
    };
  }

  function fbm(noise, x, y, octaves, lacunarity, gain) {
    octaves = octaves || 4; lacunarity = lacunarity || 2; gain = gain || 0.5;
    var amp = 1, freq = 1, sum = 0, norm = 0;
    for (var i = 0; i < octaves; i++) {
      sum += amp * noise(x * freq, y * freq);
      norm += amp; amp *= gain; freq *= lacunarity;
    }
    return sum / (norm || 1);
  }

  function vignette(b, strength, radius) {
    strength = strength == null ? 0.5 : strength;
    radius = radius == null ? 0.75 : radius;
    var cx = b.w / 2, cy = b.h / 2;
    var maxd = Math.sqrt(cx * cx + cy * cy);
    var d = b.data;
    for (var y = 0; y < b.h; y++) {
      for (var x = 0; x < b.w; x++) {
        var dx = (x - cx) / maxd, dy = (y - cy) / maxd;
        var t = clamp((Math.sqrt(dx * dx + dy * dy) - radius) / (1 - radius + 1e-6), 0, 1);
        var f = 1 - strength * U.smoothstep(t);
        var i = idx(b, x, y);
        d[i] *= f; d[i + 1] *= f; d[i + 2] *= f;
      }
    }
    return b;
  }

  function multiplyAlpha(b, factor) {
    var d = b.data;
    for (var i = 3; i < d.length; i += 4) d[i] = clamp(d[i] * factor, 0, 255);
    return b;
  }

  function downsample(b, tw, th) {
    var out = buffer(tw, th);
    var sx = b.w / tw, sy = b.h / th;
    for (var y = 0; y < th; y++) {
      for (var x = 0; x < tw; x++) {
        var r = 0, g = 0, bl = 0, a = 0, n = 0;
        var x0 = Math.floor(x * sx), x1 = Math.min(b.w, Math.ceil((x + 1) * sx));
        var y0 = Math.floor(y * sy), y1 = Math.min(b.h, Math.ceil((y + 1) * sy));
        for (var yy = y0; yy < y1; yy++) for (var xx = x0; xx < x1; xx++) {
          var i = idx(b, xx, yy);
          var al = b.data[i + 3] / 255;
          r += b.data[i] * al; g += b.data[i + 1] * al; bl += b.data[i + 2] * al; a += b.data[i + 3]; n++;
        }
        if (!n) continue;
        var o = idx(out, x, y), oa = a / n;
        out.data[o + 3] = oa;
        if (oa > 0) {
          var wa = (a / 255) || 1;
          out.data[o] = r / wa; out.data[o + 1] = g / wa; out.data[o + 2] = bl / wa;
        }
      }
    }
    return out;
  }

  function fitInto(b, maxW, maxH) {
    var s = Math.min(maxW / b.w, maxH / b.h, 1);
    if (s >= 1) return cloneBuffer(b);
    return downsample(b, Math.max(1, Math.round(b.w * s)), Math.max(1, Math.round(b.h * s)));
  }

  /* composite src over dst at offset, with opacity */
  function draw(dst, src, dx, dy, opacity) {
    opacity = opacity == null ? 1 : opacity;
    for (var y = 0; y < src.h; y++) {
      var ty = Math.round(y + dy);
      if (ty < 0 || ty >= dst.h) continue;
      for (var x = 0; x < src.w; x++) {
        var tx = Math.round(x + dx);
        if (tx < 0 || tx >= dst.w) continue;
        var si = idx(src, x, y);
        var a = (src.data[si + 3] / 255) * opacity;
        if (a > 0) blend(dst, tx, ty, src.data[si], src.data[si + 1], src.data[si + 2], a);
      }
    }
    return dst;
  }

  function alphaBounds(b) {
    var minX = b.w, minY = b.h, maxX = -1, maxY = -1;
    for (var y = 0; y < b.h; y++) for (var x = 0; x < b.w; x++) {
      if (b.data[idx(b, x, y) + 3] > 2) {
        if (x < minX) minX = x; if (x > maxX) maxX = x;
        if (y < minY) minY = y; if (y > maxY) maxY = y;
      }
    }
    if (maxX < 0) return { x: 0, y: 0, w: 0, h: 0 };
    return { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 };
  }

  function rotate(b, deg) {
    var rad = U.deg2rad(deg), cos = Math.cos(rad), sin = Math.sin(rad);
    var w = b.w, h = b.h, cx = w / 2, cy = h / 2;
    var nw = Math.ceil(Math.abs(w * cos) + Math.abs(h * sin));
    var nh = Math.ceil(Math.abs(w * sin) + Math.abs(h * cos));
    var out = buffer(nw, nh);
    for (var y = 0; y < nh; y++) {
      for (var x = 0; x < nw; x++) {
        var dx = x + 0.5 - nw / 2, dy = y + 0.5 - nh / 2;
        var sx = dx * cos + dy * sin + cx, sy = -dx * sin + dy * cos + cy;
        var ix = Math.floor(sx), iy = Math.floor(sy);
        if (ix < 0 || iy < 0 || ix >= w || iy >= h) continue;
        var i = idx(b, ix, iy), o = idx(out, x, y);
        out.data[o] = b.data[i]; out.data[o + 1] = b.data[i + 1];
        out.data[o + 2] = b.data[i + 2]; out.data[o + 3] = b.data[i + 3];
      }
    }
    return out;
  }

  return {
    buffer: buffer, cloneBuffer: cloneBuffer, clear: clear, blend: blend, idx: idx,
    fillRect: fillRect, fillCircle: fillCircle, fillEllipse: fillEllipse,
    strokeLine: strokeLine, fillPolygon: fillPolygon, strokePolyline: strokePolyline,
    linearGradient: linearGradient, radialGradient: radialGradient, sampleStops: sampleStops,
    boxBlur: boxBlur, noise2D: noise2D, fbm: fbm, vignette: vignette,
    multiplyAlpha: multiplyAlpha, downsample: downsample, fitInto: fitInto,
    draw: draw, alphaBounds: alphaBounds, rotate: rotate
  };
});
