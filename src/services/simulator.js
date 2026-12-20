/* ARTISAN — local document simulator.
   It is not a fake for show: it is the same pixel contract the real backend
   uses (RGBA buffer in, RGBA buffer out), implemented with buffers so the panel
   can be previewed and tested in a browser without Photoshop. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(require("../graphics/raster.js"), require("../core/util.js"), require("../core/log.js"));
  else { root.ARTISAN = root.ARTISAN || {}; root.ARTISAN.simulator = factory(root.ARTISAN.raster, root.ARTISAN.util, root.ARTISAN.log); }
})(typeof globalThis !== "undefined" ? globalThis : this, function (R, U, log) {
  "use strict";

  var doc = null, seq = 1, notes = [];

  function newDocument(opts) {
    opts = opts || {};
    var w = opts.width || 1600, h = opts.height || 1200;
    doc = {
      name: opts.name || "ARTISAN-Simulator.psd",
      width: w, height: h,
      resolution: opts.resolution || 72,
      colorMode: opts.colorMode || "RGB",
      layers: [],
      activeLayerId: null
    };
    var bg = R.buffer(w, h);
    R.clear(bg, 250, 250, 252, 255);
    addLayer({ name: "الخلفية", buffer: bg, kind: "pixel" });
    log.info("simulator", "مستند جديد " + w + "×" + h);
    return getDocument();
  }

  function getDocument() {
    if (!doc) return null;
    return {
      name: doc.name, width: doc.width, height: doc.height, resolution: doc.resolution,
      colorMode: doc.colorMode, layerCount: doc.layers.length,
      layers: doc.layers.map(function (l) {
        return { id: l.id, name: l.name, kind: l.kind, visible: l.visible, opacity: l.opacity, blendMode: l.blendMode };
      })
    };
  }

  function addLayer(opts) {
    if (!doc) newDocument({});
    var l = {
      id: "layer-" + (seq++),
      name: opts.name || "طبقة",
      kind: opts.kind || "pixel",
      visible: opts.visible !== false,
      opacity: opts.opacity == null ? 100 : opts.opacity,
      blendMode: opts.blendMode || "normal",
      buffer: opts.buffer || null,
      text: opts.text || null
    };
    doc.layers.push(l);
    doc.activeLayerId = l.id;
    return l.id;
  }

  function findLayer(id) {
    if (!doc) return null;
    for (var i = 0; i < doc.layers.length; i++) if (doc.layers[i].id === (id || doc.activeLayerId)) return doc.layers[i];
    return null;
  }

  function listLayers() { return getDocument() ? getDocument().layers : []; }
  function activeLayer() { var l = findLayer(null); return l ? { id: l.id, name: l.name, kind: l.kind, opacity: l.opacity, blendMode: l.blendMode } : null; }

  function createPixelLayer(buf, opts) {
    opts = opts || {};
    if (!doc) newDocument({ width: buf.w, height: buf.h });
    var id = addLayer({ name: opts.name || "طبقة ARTISAN", buffer: buf, kind: "pixel",
      blendMode: opts.blendMode || "normal", opacity: opts.opacity == null ? 100 : opts.opacity });
    return { id: id, width: buf.w, height: buf.h };
  }

  function composite() {
    if (!doc) return null;
    var out = R.buffer(doc.width, doc.height);
    R.clear(out, 255, 255, 255, 0);
    doc.layers.forEach(function (l) {
      if (!l.visible || !l.buffer) return;
      var alpha = (l.opacity == null ? 100 : l.opacity) / 100;
      for (var y = 0; y < Math.min(doc.height, l.buffer.h); y++) {
        for (var x = 0; x < Math.min(doc.width, l.buffer.w); x++) {
          var i = R.idx(l.buffer, x, y);
          var a = (l.buffer.data[i + 3] / 255) * alpha;
          if (a <= 0) continue;
          R.blend(out, x, y, l.buffer.data[i], l.buffer.data[i + 1], l.buffer.data[i + 2], a);
        }
      }
    });
    return out;
  }

  function applyToActiveLayer(fn, opts) {
    var l = findLayer(null);
    if (!l) return { ok: false, reason: "no-layer" };
    var src = l.buffer || composite();
    var copy = R.cloneBuffer(src);
    var result = fn(copy, { width: copy.w, height: copy.h, layer: { id: l.id, name: l.name } }) || copy;
    l.buffer = result;
    return { ok: true, layerId: l.id, width: result.w, height: result.h };
  }

  function createTextLayer(opts) {
    opts = opts || {};
    if (!doc) newDocument({});
    var id = addLayer({ name: opts.name || ("نص: " + String(opts.text || "").slice(0, 18)), kind: "text",
      text: { text: opts.text || "", font: opts.font, size: opts.size, color: opts.color,
        direction: opts.direction || "rtl", align: opts.align || "right" } });
    return { id: id, kind: "text" };
  }

  function createGuide(opts) {
    opts = opts || {};
    if (!doc) return { ok: false };
    return { ok: true, orientation: opts.orientation || "vertical", position: opts.position || 0 };
  }

  function createDocument(opts) { return newDocument(opts); }
  function selectionBounds() { return null; }
  function setBlendMode(id, mode) { var l = findLayer(id); if (l) l.blendMode = mode; return !!l; }
  function setOpacity(id, v) { var l = findLayer(id); if (l) l.opacity = v; return !!l; }
  function deleteLayer(id) {
    if (!doc) return false;
    var i = -1;
    for (var k = 0; k < doc.layers.length; k++) if (doc.layers[k].id === id) i = k;
    if (i < 0) return false;
    doc.layers.splice(i, 1);
    return true;
  }
  function saveAs(opts) { return { ok: true, path: (opts && opts.path) || "simulator://export.png" }; }
  function notify(msg) { notes.push(String(msg)); }
  function modal(label, fn) { return fn(); }
  function reset() { doc = null; seq = 1; notes = []; }

  function capabilities() {
    return { realPhotoshop: false, layers: true, text: true, guides: true, pixels: true,
      save: true, batchPlay: false, note: "محاكي محلي للتجربة والاختبار الآلي" };
  }

  return { newDocument: newDocument, getDocument: getDocument, listLayers: listLayers,
    activeLayer: activeLayer, createPixelLayer: createPixelLayer, applyToActiveLayer: applyToActiveLayer,
    createTextLayer: createTextLayer, createGuide: createGuide, createDocument: createDocument,
    selectionBounds: selectionBounds, setBlendMode: setBlendMode, setOpacity: setOpacity,
    deleteLayer: deleteLayer, saveAs: saveAs, notify: notify, modal: modal, reset: reset,
    composite: composite, capabilities: capabilities, notes: function () { return notes.slice(); },
    addLayer: addLayer, findLayer: findLayer };
});
