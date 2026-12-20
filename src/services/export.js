/* ARTISAN — export presets and encoders.
   PNG is encoded by ARTISAN itself (src/graphics/png.js). JPEG and WebP go
   through the host: Photoshop's Imaging API inside the plugin, a canvas in the
   browser. If a format has no encoder in the current host the export says so
   instead of writing a broken file. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(require("../graphics/raster.js"), require("../graphics/png.js"), require("../core/util.js"), require("../core/log.js"));
  else { root.ARTISAN = root.ARTISAN || {}; root.ARTISAN.exporter = factory(root.ARTISAN.raster, root.ARTISAN.png, root.ARTISAN.util, root.ARTISAN.log); }
})(typeof globalThis !== "undefined" ? globalThis : this, function (R, PNG, U, log) {
  "use strict";

  var PRESETS = [
    { id: "ig-post", ar: "إنستجرام منشور", platform: "Instagram", width: 1080, height: 1080, dpi: 72, format: "png" },
    { id: "ig-story", ar: "إنستجرام ستوري", platform: "Instagram", width: 1080, height: 1920, dpi: 72, format: "png" },
    { id: "x-post", ar: "منشور X", platform: "X", width: 1600, height: 900, dpi: 72, format: "png" },
    { id: "li-post", ar: "لينكدإن منشور", platform: "LinkedIn", width: 1200, height: 627, dpi: 72, format: "png" },
    { id: "yt-thumb", ar: "يوتيوب مصغّرة", platform: "YouTube", width: 1280, height: 720, dpi: 72, format: "png" },
    { id: "fb-cover", ar: "فيسبوك غلاف", platform: "Facebook", width: 1640, height: 624, dpi: 72, format: "png" },
    { id: "web-720", ar: "ويب 720p", platform: "Web", width: 1280, height: 720, dpi: 72, format: "png" },
    { id: "web-1080", ar: "ويب 1080p", platform: "Web", width: 1920, height: 1080, dpi: 72, format: "png" },
    { id: "web-4k", ar: "ويب 4K", platform: "Web", width: 3840, height: 2160, dpi: 72, format: "png" },
    { id: "print-a4", ar: "طباعة A4", platform: "Print", width: 2480, height: 3508, dpi: 300, format: "png" },
    { id: "print-a3", ar: "طباعة A3", platform: "Print", width: 3508, height: 4961, dpi: 300, format: "png" },
    { id: "card", ar: "بطاقة عمل", platform: "Print", width: 1050, height: 600, dpi: 300, format: "png" },
    { id: "thumb-400", ar: "مصغّرة 400", platform: "Web", width: 400, height: 400, dpi: 72, format: "png" }
  ];

  var NAME_PATTERNS = [
    { id: "name", ar: "الاسم", pattern: "{name}" },
    { id: "name-size", ar: "الاسم + المقاس", pattern: "{name}-{w}x{h}" },
    { id: "name-size-date", ar: "الاسم + المقاس + التاريخ", pattern: "{name}-{w}x{h}-{date}" },
    { id: "name-preset", ar: "الاسم + الإعداد", pattern: "{name}-{preset}" }
  ];

  var FORMATS = [
    { id: "png", ar: "PNG", lossless: true, alpha: true },
    { id: "jpg", ar: "JPEG", lossless: false, alpha: false },
    { id: "webp", ar: "WebP", lossless: false, alpha: true },
    { id: "svg", ar: "SVG", vector: true }
  ];

  function preset(id) {
    for (var i = 0; i < PRESETS.length; i++) if (PRESETS[i].id === id) return PRESETS[i];
    return PRESETS[0];
  }

  function filename(pattern, vars) {
    var p = pattern || "{name}";
    return p.replace(/\{(\w+)\}/g, function (m, k) {
      if (k === "date") return new Date().toISOString().slice(0, 10);
      return vars[k] != null ? String(vars[k]) : m;
    });
  }

  function resize(buf, w, h, mode) {
    mode = mode || "cover";
    var scale;
    if (mode === "stretch") {
      var out = R.buffer(w, h);
      for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
        var sx = Math.min(buf.w - 1, Math.floor((x / w) * buf.w));
        var sy = Math.min(buf.h - 1, Math.floor((y / h) * buf.h));
        var si = R.idx(buf, sx, sy), di = R.idx(out, x, y);
        out.data[di] = buf.data[si]; out.data[di + 1] = buf.data[si + 1];
        out.data[di + 2] = buf.data[si + 2]; out.data[di + 3] = buf.data[si + 3];
      }
      return out;
    }
    scale = mode === "contain" ? Math.min(w / buf.w, h / buf.h) : Math.max(w / buf.w, h / buf.h);
    var tw = Math.max(1, Math.round(buf.w * scale)), th = Math.max(1, Math.round(buf.h * scale));
    var scaled = R.downsample(buf, tw, th);
    var canvas = R.buffer(w, h);
    R.draw(canvas, scaled, Math.round((w - tw) / 2), Math.round((h - th) / 2), 1);
    return canvas;
  }

  function flatten(buf, bgHex) {
    var out = R.cloneBuffer(buf);
    var c = bgHex || "#ffffff";
    var r = parseInt(c.slice(1, 3), 16), g = parseInt(c.slice(3, 5), 16), b = parseInt(c.slice(5, 7), 16);
    for (var i = 0; i < out.data.length; i += 4) {
      var a = out.data[i + 3] / 255;
      out.data[i] = Math.round(out.data[i] * a + r * (1 - a));
      out.data[i + 1] = Math.round(out.data[i + 1] * a + g * (1 - a));
      out.data[i + 2] = Math.round(out.data[i + 2] * a + b * (1 - a));
      out.data[i + 3] = 255;
    }
    return out;
  }

  /* encode with whatever the host really has */
  async function encode(buf, format, opts) {
    opts = opts || {};
    format = format || "png";
    if (format === "png") return { bytes: PNG.encode(buf.data, buf.w, buf.h), mime: "image/png", format: "png", encoder: "artisan" };
    var flat = format === "jpg" ? flatten(buf, opts.background || "#ffffff") : buf;
    if (typeof require === "function") {
      try {
        var ps = require("photoshop");
        if (ps && ps.imaging) {
          var imageData = await ps.imaging.createImageDataFromBuffer(flat.data, {
            width: flat.w, height: flat.h, components: 4, componentSize: 8,
            colorSpace: "RGB", colorProfile: "sRGB IEC61966-2.1"
          });
          var b64 = await ps.imaging.encodeImageData({ imageData: imageData, base64: true, format: format === "jpg" ? "jpeg" : format });
          if (imageData.dispose) imageData.dispose();
          return { base64: b64, mime: format === "jpg" ? "image/jpeg" : "image/webp", format: format, encoder: "photoshop" };
        }
      } catch (e) { /* fall through to canvas or a clear refusal */ }
    }
    if (typeof document !== "undefined") {
      try {
        var canvas = document.createElement("canvas");
        canvas.width = flat.w; canvas.height = flat.h;
        var ctx = canvas.getContext("2d");
        var img = ctx.createImageData(flat.w, flat.h);
        img.data.set(flat.data.subarray ? flat.data.subarray(0, flat.w * flat.h * 4) : flat.data);
        ctx.putImageData(img, 0, 0);
        var mime = format === "jpg" ? "image/jpeg" : "image/webp";
        var blob = await new Promise(function (res) { canvas.toBlob(res, mime, (opts.quality || 90) / 100); });
        if (blob) {
          var arr = new Uint8Array(await blob.arrayBuffer());
          return { bytes: arr, mime: mime, format: format, encoder: "canvas" };
        }
      } catch (e2) { /* fall through */ }
    }
    return { error: "لا يوجد مُرمِّز " + format.toUpperCase() + " في هذه البيئة. PNG متاح دائمًا.", format: format };
  }

  function estimateBytes(w, h, format) {
    if (format === "png") return Math.round(w * h * 4 * 0.55);
    if (format === "jpg") return Math.round(w * h * 0.35);
    return Math.round(w * h * 0.3);
  }

  return { PRESETS: PRESETS, NAME_PATTERNS: NAME_PATTERNS, FORMATS: FORMATS, preset: preset,
    filename: filename, resize: resize, flatten: flatten, encode: encode, estimateBytes: estimateBytes };
});
