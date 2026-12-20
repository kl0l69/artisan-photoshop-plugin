/* ARTISAN — Shadow & Lighting Studio engine.
   Works on RGBA buffers whose alpha channel is the silhouette, so the same
   code serves a pasted logo, a rendered shape or an imported PNG. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(require("./raster.js"), require("../core/util.js"));
  else { root.ARTISAN = root.ARTISAN || {}; root.ARTISAN.shadows = factory(root.ARTISAN.raster, root.ARTISAN.util); }
})(typeof globalThis !== "undefined" ? globalThis : this, function (R, U) {
  "use strict";

  var PRESETS = [
    { id: "soft", ar: "ظل ناعم", en: "Soft Drop", angle: 90, distance: 12, blur: 18, spread: 0, opacity: 32 },
    { id: "hard", ar: "ظل حاد", en: "Hard Drop", angle: 90, distance: 10, blur: 0, spread: 0, opacity: 55 },
    { id: "float", ar: "طافي", en: "Floating", angle: 90, distance: 26, blur: 34, spread: -6, opacity: 26 },
    { id: "long", ar: "ظل طويل", en: "Long Shadow", angle: 45, distance: 0, blur: 0, spread: 0, opacity: 40 },
    { id: "glow", ar: "توهج", en: "Glow", angle: 90, distance: 0, blur: 28, spread: 6, opacity: 55 },
    { id: "rim", ar: "ضوء حافة", en: "Rim Light", angle: 135, distance: 0, blur: 4, spread: 0, opacity: 70 }
  ];

  function hex(h) {
    var s = String(h || "#000000").replace("#", "");
    if (s.length === 3) s = s[0] + s[0] + s[1] + s[1] + s[2] + s[2];
    if (!/^[0-9a-fA-F]{6}$/.test(s)) s = "000000";
    return { r: parseInt(s.slice(0, 2), 16), g: parseInt(s.slice(2, 4), 16), b: parseInt(s.slice(4, 6), 16) };
  }

  function padded(b, pad) {
    var out = R.buffer(b.w + pad * 2, b.h + pad * 2);
    R.draw(out, b, pad, pad, 1);
    return out;
  }

  function shadowLayer(b, o) {
    var col = hex(o.color || "#000000");
    var alpha = new Float32Array(b.w * b.h);
    for (var i = 0, p = 3; i < b.data.length; i += 4, p++) alpha[p] = b.data[i + 3] / 255;
    /* spread grows or shrinks the silhouette before it is blurred */
    var spread = Math.round(o.spread || 0);
    if (spread !== 0) {
      var tmp = new Float32Array(alpha.length);
      var rad = Math.abs(spread), grow = spread > 0;
      for (var y = 0; y < b.h; y++) for (var x = 0; x < b.w; x++) {
        var best = grow ? 0 : 1;
        for (var dy = -rad; dy <= rad; dy++) for (var dx = -rad; dx <= rad; dx++) {
          var sx = x + dx, sy = y + dy;
          if (sx < 0 || sy < 0 || sx >= b.w || sy >= b.h) continue;
          var v = alpha[sy * b.w + sx];
          if (grow ? v > best : v < best) best = v;
        }
        tmp[y * b.w + x] = best;
      }
      alpha = tmp;
    }
    var layer = R.buffer(b.w, b.h);
    for (var k = 0; k < alpha.length; k++) {
      var a = alpha[k] * ((o.opacity == null ? 40 : o.opacity) / 100);
      var o4 = k * 4;
      layer.data[o4] = col.r; layer.data[o4 + 1] = col.g; layer.data[o4 + 2] = col.b;
      layer.data[o4 + 3] = Math.round(U.clamp(a, 0, 1) * 255);
    }
    if (o.blur) R.boxBlur(layer, Math.max(1, Math.round(o.blur)), Math.max(2, Math.round(o.blur / 2)));
    return layer;
  }

  function offset(angleDeg, distance) {
    var rad = U.deg2rad(angleDeg || 90);
    return { x: Math.round(Math.cos(rad) * distance), y: Math.round(Math.sin(rad) * distance) };
  }

  function dropShadow(b, o) {
    o = o || {};
    var pad = Math.max(Math.abs(o.distance || 0), 0) + (o.blur || 0) * 2 + Math.abs(o.spread || 0) + 2;
    var base = padded(b, Math.ceil(pad));
    var sh = shadowLayer(base, o);
    var off = offset(o.angle, o.distance || 0);
    var out = R.buffer(base.w, base.h);
    R.draw(out, sh, off.x, off.y, 1);
    R.draw(out, base, 0, 0, 1);
    return out;
  }

  function innerShadow(b, o) {
    o = o || {};
    var col = hex(o.color || "#000000");
    var src = R.cloneBuffer(b);
    var inv = R.buffer(b.w, b.h);
    for (var i = 0; i < src.data.length; i += 4) {
      var inside = src.data[i + 3] > 8;
      inv.data[i] = col.r; inv.data[i + 1] = col.g; inv.data[i + 2] = col.b;
      inv.data[i + 3] = inside ? 255 : 0;
    }
    /* invert the mask, offset and blur it: the blurred hole is the inner shadow */
    for (var j = 3; j < inv.data.length; j += 4) inv.data[j] = 255 - inv.data[j];
    var sh = shadowLayer(inv, { color: o.color, opacity: o.opacity == null ? 60 : o.opacity, blur: o.blur || 8, spread: 0 });
    var off = offset(o.angle, o.distance || 0);
    var shifted = R.buffer(b.w, b.h);
    R.draw(shifted, sh, off.x, off.y, 1);
    var out = R.cloneBuffer(src);
    for (var y = 0; y < out.h; y++) for (var x = 0; x < out.w; x++) {
      var oi = R.idx(out, x, y);
      if (out.data[oi + 3] < 8) continue;
      var si = R.idx(shifted, x, y);
      var a = (shifted.data[si + 3] / 255);
      if (a <= 0) continue;
      out.data[oi] = Math.round(out.data[oi] * (1 - a) + col.r * a);
      out.data[oi + 1] = Math.round(out.data[oi + 1] * (1 - a) + col.g * a);
      out.data[oi + 2] = Math.round(out.data[oi + 2] * (1 - a) + col.b * a);
    }
    return out;
  }

  function glow(b, o) {
    o = o || {};
    var pad = Math.ceil((o.blur || 24) * 2 + Math.abs(o.spread || 0) + 2);
    var base = padded(b, pad);
    var gl = shadowLayer(base, { color: o.color || "#66c2ff", opacity: o.opacity == null ? 60 : o.opacity,
      blur: o.blur || 24, spread: o.spread || 0 });
    var out = R.buffer(base.w, base.h);
    R.draw(out, gl, 0, 0, 1);
    R.draw(out, base, 0, 0, 1);
    return out;
  }

  function longShadow(b, o) {
    o = o || {};
    var col = hex(o.color || "#000000");
    var len = Math.max(1, Math.round(o.length || Math.min(b.w, b.h) * 0.8));
    var rad = U.deg2rad(o.angle == null ? 45 : o.angle);
    var dx = Math.cos(rad), dy = Math.sin(rad);
    var out = R.buffer(b.w, b.h);
    var op = (o.opacity == null ? 40 : o.opacity) / 100;
    for (var s = len; s >= 1; s--) {
      var ox = Math.round(dx * s), oy = Math.round(dy * s);
      var fade = op * (1 - s / (len + 1)) * 0.9;
      for (var y = 0; y < b.h; y++) {
        var ty = y - oy;
        if (ty < 0 || ty >= b.h) continue;
        for (var x = 0; x < b.w; x++) {
          var tx = x - ox;
          if (tx < 0 || tx >= b.w) continue;
          var a = b.data[R.idx(b, tx, ty) + 3] / 255;
          if (a < 0.02) continue;
          R.blend(out, x, y, col.r, col.g, col.b, a * fade);
        }
      }
    }
    R.draw(out, b, 0, 0, 1);
    return out;
  }

  function rimLight(b, o) {
    o = o || {};
    var col = hex(o.color || "#ffffff");
    var rad = U.deg2rad(o.angle == null ? 135 : o.angle);
    var lx = Math.cos(rad), ly = Math.sin(rad);
    var width = Math.max(1, Math.round(o.width || 3));
    var op = (o.opacity == null ? 70 : o.opacity) / 100;
    /* a rim is the silhouette edge that faces the light: erode along -light and subtract */
    var eroded = R.buffer(b.w, b.h);
    for (var y = 0; y < b.h; y++) for (var x = 0; x < b.w; x++) {
      var keep = 1;
      for (var s = 1; s <= width; s++) {
        var sx = Math.round(x + lx * s), sy = Math.round(y + ly * s);
        if (sx < 0 || sy < 0 || sx >= b.w || sy >= b.h) { keep = 0; break; }
        if (b.data[R.idx(b, sx, sy) + 3] < 16) { keep = 0; break; }
      }
      if (keep) continue;
      var i = R.idx(b, x, y);
      if (b.data[i + 3] < 16) continue;
      eroded.data[i] = col.r; eroded.data[i + 1] = col.g; eroded.data[i + 2] = col.b;
      eroded.data[i + 3] = Math.round(op * 255);
    }
    if (o.blur) R.boxBlur(eroded, Math.max(1, Math.round(o.blur)), 1);
    var out = R.cloneBuffer(b);
    R.draw(out, eroded, 0, 0, 1);
    return out;
  }

  function castShadow(b, o) {
    o = o || {};
    var col = hex(o.color || "#000000");
    var rad = U.deg2rad(o.angle == null ? 55 : o.angle);
    var dist = o.distance == null ? 40 : o.distance;
    var skew = Math.tan(U.deg2rad(o.perspective == null ? 55 : o.perspective));
    var pad = Math.ceil(dist + (o.blur || 14) * 2 + 4);
    var base = padded(b, pad);
    var proj = R.buffer(base.w, base.h);
    for (var y = 0; y < base.h; y++) {
      /* rows further from the horizon are pushed further along the light axis */
      var t = (y / base.h) * skew * dist;
      var ox = Math.round(Math.cos(rad) * (dist + t * 0.35));
      var oy = Math.round(Math.sin(rad) * dist + t * 0.15);
      for (var x = 0; x < base.w; x++) {
        var sx = x - ox, sy = y - oy;
        if (sx < 0 || sy < 0 || sx >= base.w || sy >= base.h) continue;
        var a = base.data[R.idx(base, sx, sy) + 3] / 255;
        if (a < 0.02) continue;
        var i = R.idx(proj, x, y);
        proj.data[i] = col.r; proj.data[i + 1] = col.g; proj.data[i + 2] = col.b;
        proj.data[i + 3] = Math.max(proj.data[i + 3], Math.round(a * 255 * (o.opacity == null ? 45 : o.opacity) / 100));
      }
    }
    if (o.blur) R.boxBlur(proj, Math.max(1, Math.round(o.blur)), 2);
    var out = R.buffer(base.w, base.h);
    R.draw(out, proj, 0, 0, 1);
    R.draw(out, base, 0, 0, 1);
    return out;
  }

  /* directional relight: shade the artwork by where it sits against the light axis */
  function relight(b, o) {
    o = o || {};
    var rad = U.deg2rad(o.angle == null ? 135 : o.angle);
    var lx = Math.cos(rad), ly = Math.sin(rad);
    var k = (o.intensity == null ? 50 : o.intensity) / 100;
    var bb = R.alphaBounds(b);
    var out = R.cloneBuffer(b);
    if (!bb.w) return out;
    for (var y = 0; y < b.h; y++) for (var x = 0; x < b.w; x++) {
      var i = R.idx(b, x, y);
      if (out.data[i + 3] < 8) continue;
      var u = ((x - bb.x) / bb.w) * lx + ((y - bb.y) / bb.h) * ly;
      var shade = 1 + u * k * 0.8;
      out.data[i] = Math.round(U.clamp(out.data[i] * shade, 0, 255));
      out.data[i + 1] = Math.round(U.clamp(out.data[i + 1] * shade, 0, 255));
      out.data[i + 2] = Math.round(U.clamp(out.data[i + 2] * shade, 0, 255));
    }
    return out;
  }

  function apply(b, o) {
    o = o || {};
    switch (o.kind) {
      case "drop": return dropShadow(b, o);
      case "inner": return innerShadow(b, o);
      case "glow": return glow(b, o);
      case "long": return longShadow(b, Object.assign({ length: o.distance }, o));
      case "rim": return rimLight(b, o);
      case "cast": return castShadow(b, o);
      case "relight": return relight(b, o);
      default: return R.cloneBuffer(b);
    }
  }

  return { PRESETS: PRESETS, dropShadow: dropShadow, innerShadow: innerShadow, glow: glow,
    longShadow: longShadow, rimLight: rimLight, castShadow: castShadow, relight: relight, apply: apply };
});
