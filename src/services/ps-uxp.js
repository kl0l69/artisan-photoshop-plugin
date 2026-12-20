/* ARTISAN — the real Photoshop backend (UXP).
   All calls follow the documented UXP Photoshop API: executeAsModal for every
   document mutation, the Imaging API for pixels, batchPlay for descriptor-level
   operations that have no DOM method. This file only runs inside Photoshop. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(require("../core/log.js"), require("../core/errors.js"));
  else { root.ARTISAN = root.ARTISAN || {}; root.ARTISAN.psUxp = factory(root.ARTISAN.log, root.ARTISAN.errors); }
})(typeof globalThis !== "undefined" ? globalThis : this, function (log, errors) {
  "use strict";

  /* loaded in a browser preview this file must not crash: the real API is only
     bound when the panel actually runs inside Photoshop */
  var ps = null;
  try { if (typeof require === "function") ps = require("photoshop"); } catch (e) { ps = null; }
  var app = ps ? ps.app : null, core = ps ? ps.core : null;
  var action = ps ? ps.action : null, imaging = ps ? ps.imaging : null;
  var CODES = errors.CODES;

  function ensure() {
    if (!ps) errors.fail(CODES.NOT_SUPPORTED, "واجهة فوتوشوب غير متاحة: هذه الشيفرة تعمل داخل Photoshop فقط");
  }

  function doc() {
    ensure();
    if (!app.documents || !app.documents.length) errors.fail(CODES.NO_DOCUMENT, "افتح مستندًا في فوتوشوب أولًا");
    return app.activeDocument;
  }

  function modal(label, fn) {
    return core.executeAsModal(fn, { commandName: label || "ARTISAN" });
  }

  function getDocument() {
    if (!ps) return null;
    if (!app.documents || !app.documents.length) return null;
    var d = app.activeDocument;
    return {
      id: d.id,
      name: d.title || d.name,
      width: Math.round(d.width),
      height: Math.round(d.height),
      resolution: d.resolution,
      colorMode: String(d.mode && d.mode.toString ? d.mode.toString() : d.mode || "RGB"),
      layerCount: d.layers.length,
      layers: listLayers()
    };
  }

  function listLayers() {
    if (!ps || !app.documents || !app.documents.length) return [];
    return app.activeDocument.layers.map(function (l) {
      return { id: l.id, name: l.name, kind: l.kind, visible: l.visible, opacity: l.opacity, blendMode: l.blendMode };
    });
  }

  function activeLayer() {
    if (!ps || !app.documents || !app.documents.length) return null;
    var l = app.activeDocument.activeLayers[0];
    return l ? { id: l.id, name: l.name, kind: l.kind, opacity: l.opacity, blendMode: l.blendMode } : null;
  }

  async function bufferToImageData(buf) {
    var chunky = new Uint8Array(buf.w * buf.h * 4);
    chunky.set(buf.data.subarray ? buf.data.subarray(0, chunky.length) : buf.data);
    return imaging.createImageDataFromBuffer(chunky.buffer, {
      width: buf.w, height: buf.h, components: 4, componentSize: 8,
      colorSpace: "RGB", colorProfile: "sRGB IEC61966-2.1"
    });
  }

  /* create a new pixel layer and fill it with the buffer at document size */
  function createPixelLayer(buf, opts) {
    opts = opts || {};
    return modal(opts.label || "ARTISAN: إنشاء طبقة", async function () {
      var d = doc();
      var made = await action.batchPlay([{
        _obj: "make",
        _target: [{ _ref: "layer" }],
        using: { _obj: "layer", name: opts.name || "ARTISAN" }
      }], { synchronousExecution: false, modalBehavior: "execute" });
      var layerID = made && made[0] && made[0].layerID ? made[0].layerID : d.activeLayers[0].id;
      /* place the artwork on a document-sized canvas so its own offsets survive */
      var imageData = await bufferToImageData(buf);
      await imaging.putPixels({ documentID: d.id, layerID: layerID, imageData: imageData, replace: true });
      if (opts.blendMode && opts.blendMode !== "normal") await setBlendMode(layerID, opts.blendMode);
      if (opts.opacity != null && opts.opacity !== 100) await setOpacity(layerID, opts.opacity);
      log.info("uxp", "طبقة جديدة " + (opts.name || "") + " #" + layerID);
      return { id: layerID, width: buf.w, height: buf.h };
    });
  }

  /* read the active layer pixels, let fn rewrite them, write them back */
  function applyToActiveLayer(fn, opts) {
    opts = opts || {};
    return modal(opts.label || "ARTISAN: معالجة الطبقة", async function () {
      var d = doc();
      var layer = d.activeLayers[0];
      if (!layer) errors.fail(CODES.NO_SELECTION, "اختر طبقة بكسل أولًا");
      var got = await imaging.getPixels({
        documentID: d.id, layerID: layer.id, componentSize: 8, applyAlpha: false
      });
      var imageData = got.imageData;
      var raw = await imageData.getData({ chunky: true });
      var bytes = new Uint8Array(raw);
      var w = imageData.width, h = imageData.height;
      var buffer = { w: w, h: h, data: bytes };
      var out = fn(buffer, { width: w, height: h, layer: { id: layer.id, name: layer.name } }) || buffer;
      var newImage = await imaging.createImageDataFromBuffer(out.data.buffer || out.data, {
        width: out.w, height: out.h, components: 4, componentSize: 8,
        colorSpace: "RGB", colorProfile: "sRGB IEC61966-2.1"
      });
      await imaging.putPixels({ documentID: d.id, layerID: layer.id, imageData: newImage, replace: true });
      if (imageData.dispose) imageData.dispose();
      if (newImage.dispose) newImage.dispose();
      return { ok: true, layerId: layer.id, width: out.w, height: out.h };
    });
  }

  function createTextLayer(opts) {
    opts = opts || {};
    return modal("ARTISAN: طبقة نص", async function () {
      var d = doc();
      function descriptor(withFont) {
        var style = {
          _obj: "textStyle",
          size: { _unit: "pointsUnit", _value: opts.size || 48 },
          color: { _obj: "RGBColor", red: opts.rgb ? opts.rgb.r : 255, grain: opts.rgb ? opts.rgb.g : 255, blue: opts.rgb ? opts.rgb.b : 255 },
          direction: opts.direction === "ltr" ? "leftToRight" : "rightToLeft"
        };
        /* fontPostScriptName must be a real PostScript name; a family name makes
           Photoshop reject the whole descriptor, so it is dropped on retry */
        if (withFont) style.fontPostScriptName = opts.font || "Cairo-Regular";
        return {
          _obj: "make",
          _target: [{ _ref: "textLayer" }],
          using: {
            _obj: "textLayer",
            name: opts.name || (opts.text || "").slice(0, 24),
            textKey: opts.text || "",
            textStyleRange: [{ _obj: "textStyleRange", from: 0, to: (opts.text || "").length, textStyle: style }],
            paragraphStyleRange: [{
              _obj: "paragraphStyleRange", from: 0, to: (opts.text || "").length,
              paragraphStyle: {
                _obj: "paragraphStyle",
                align: opts.align === "center" ? "center" : (opts.align === "left" ? "left" : "right"),
                direction: opts.direction === "ltr" ? "leftToRight" : "rightToLeft"
              }
            }]
          }
        };
      }
      var res;
      try {
        res = await action.batchPlay([descriptor(true)], { synchronousExecution: false, modalBehavior: "execute" });
      } catch (e) {
        log.warn("uxp", "الخط " + (opts.font || "?") + " لم يُقبل، إنشاء النص بالخط الافتراضي", String(e));
        res = await action.batchPlay([descriptor(false)], { synchronousExecution: false, modalBehavior: "execute" });
      }
      var id = res && res[0] && res[0].layerID ? res[0].layerID : d.activeLayers[0].id;
      return { id: id, kind: "text" };
    });
  }

  function createGuide(opts) {
    opts = opts || {};
    return modal("ARTISAN: دليل", async function () {
      var d = doc();
      await action.batchPlay([{
        _obj: "make",
        _target: [{ _ref: "guide" }],
        new: { _obj: "guide", position: { _unit: "pixelsUnit", _value: opts.position || 0 },
          orientation: opts.orientation === "horizontal" ? "horizontal" : "vertical" }
      }], { synchronousExecution: false, modalBehavior: "execute" });
      return { ok: true };
    });
  }

  function createDocument(opts) {
    opts = opts || {};
    return modal("ARTISAN: مستند جديد", async function () {
      var d = await app.documents.add({
        width: opts.width || 1600, height: opts.height || 1200,
        resolution: opts.resolution || 300, mode: opts.colorMode || "RGBColor",
        fill: "white", name: opts.name || "ARTISAN"
      });
      return { id: d.id, width: d.width, height: d.height };
    });
  }

  function selectionBounds() {
    try {
      var d = doc();
      var sel = d.selection && d.selection.bounds;
      if (!sel) return null;
      return { left: sel.left, top: sel.top, right: sel.right, bottom: sel.bottom };
    } catch (e) { return null; }
  }

  function setBlendMode(id, mode) {
    return action.batchPlay([{
      _obj: "set", _target: [{ _ref: "layer", _id: id }],
      to: { _obj: "layer", mode: { _enum: "blendMode", _value: mapBlend(mode) } }
    }], { synchronousExecution: false, modalBehavior: "execute" });
  }

  function setOpacity(id, value) {
    return action.batchPlay([{
      _obj: "set", _target: [{ _ref: "layer", _id: id }],
      to: { _obj: "layer", opacity: { _unit: "percentUnit", _value: value } }
    }], { synchronousExecution: false, modalBehavior: "execute" });
  }

  function mapBlend(mode) {
    var map = { normal: "normal", multiply: "multiply", screen: "screen", overlay: "overlay",
      softLight: "softLight", hardLight: "hardLight", colorDodge: "colorDodge", colorBurn: "colorBurn",
      darken: "darken", lighten: "lighten", difference: "difference", exclusion: "exclusion",
      hue: "hue", saturation: "saturation", color: "color", luminosity: "luminosity", linearDodge: "linearDodge" };
    return map[mode] || "normal";
  }

  function deleteLayer(id) {
    return modal("ARTISAN: حذف طبقة", async function () {
      await action.batchPlay([{ _obj: "delete", _target: [{ _ref: "layer", _id: id }] }],
        { synchronousExecution: false, modalBehavior: "execute" });
      return true;
    });
  }

  function saveAs(opts) {
    opts = opts || {};
    return modal("ARTISAN: حفظ", async function () {
      var d = doc();
      var uxpfs = require("uxp").storage.localFileSystem;
      var folder = opts.folder || await uxpfs.getFolder();
      var file = await folder.createFile(opts.name || "artisan-export.png", { overwrite: true });
      var format = opts.format === "jpg" ? ps.constants.SaveDocumentType.JPEG
        : opts.format === "psd" ? ps.constants.SaveDocumentType.PHOTOSHOP
        : ps.constants.SaveDocumentType.PNG;
      await d.saveAs(file, { compression: opts.quality || 90 }, format === ps.constants.SaveDocumentType.PNG);
      return { ok: true, path: file.nativePath || file.name };
    });
  }

  function notify(msg) {
    try { app.showAlert(String(msg)); } catch (e) { log.warn("uxp", "تعذّر عرض تنبيه", String(e)); }
  }

  function capabilities() {
    if (!ps) return { realPhotoshop: false, note: "خارج فوتوشوب" };
    return { realPhotoshop: true, layers: true, text: true, guides: true, pixels: true,
      save: true, batchPlay: true, imaging: typeof imaging !== "undefined",
      version: (app.version || "").toString(), note: "يعمل داخل فوتوشوب عبر UXP" };
  }

  return { getDocument: getDocument, listLayers: listLayers, activeLayer: activeLayer,
    createPixelLayer: createPixelLayer, applyToActiveLayer: applyToActiveLayer,
    createTextLayer: createTextLayer, createGuide: createGuide, createDocument: createDocument,
    selectionBounds: selectionBounds, setBlendMode: setBlendMode, setOpacity: setOpacity,
    deleteLayer: deleteLayer, saveAs: saveAs, notify: notify, modal: modal, capabilities: capabilities };
});
