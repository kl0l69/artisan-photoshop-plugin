/* ARTISAN — the one door to Photoshop.
   Everything above this file talks to this interface only, which is what lets
   the same code run against a real document (ps-uxp) or the local simulator
   used by the browser preview and the automated tests. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(require("../core/log.js"), require("../core/errors.js"));
  else { root.ARTISAN = root.ARTISAN || {}; root.ARTISAN.photoshop = factory(root.ARTISAN.log, root.ARTISAN.errors); }
})(typeof globalThis !== "undefined" ? globalThis : this, function (log, errors) {
  "use strict";

  var impl = null, kind = "simulator";
  var G = typeof globalThis !== "undefined" ? globalThis : this;

  function simulatorModule() {
    if (typeof module === "object" && module.exports && typeof require === "function") return require("./simulator.js");
    return G.ARTISAN && G.ARTISAN.simulator;
  }

  function detect() {
    try {
      if (typeof require === "function") {
        var ps = require("photoshop");
        if (ps && ps.app) return "uxp";
      }
    } catch (e) { /* not inside Photoshop */ }
    return "simulator";
  }

  function init(options) {
    options = options || {};
    kind = options.force || detect();
    if (kind === "uxp") {
      try { impl = require("./ps-uxp.js"); }
      catch (e) { log.error("photoshop", "تعذّر تحميل واجهة فوتوشوب، تم التحويل إلى المحاكي", String(e)); kind = "simulator"; }
    }
    if (!impl || kind === "simulator") {
      impl = simulatorModule();
      kind = "simulator";
    }
    if (!impl) throw new Error("تعذّر تحميل محرك المستند المحلي");
    log.info("photoshop", "backend=" + kind);
    return kind;
  }

  function backend() {
    if (!impl) init();
    return { kind: kind, api: impl };
  }

  function call(name, args) {
    var b = backend();
    if (typeof b.api[name] !== "function") {
      errors.fail(errors.CODES.NOT_SUPPORTED, "هذه العملية غير متاحة في " + (kind === "uxp" ? "فوتوشوب" : "المحاكي") + ": " + name);
    }
    return b.api[name].apply(b.api, args || []);
  }

  var api = {
    init: init,
    backend: backend,
    isPhotoshop: function () { return (impl ? kind : init()) === "uxp"; },
    capabilities: function () { return impl ? impl.capabilities() : {}; },
    hasDocument: function () { return !!(impl && impl.getDocument && impl.getDocument()); },
    getDocument: function () { return impl && impl.getDocument ? impl.getDocument() : null; },
    listLayers: function () { return impl && impl.listLayers ? impl.listLayers() : []; },
    createPixelLayer: function (buf, opts) { return call("createPixelLayer", [buf, opts]); },
    applyToActiveLayer: function (fn, opts) { return call("applyToActiveLayer", [fn, opts]); },
    createTextLayer: function (opts) { return call("createTextLayer", [opts]); },
    createGuide: function (opts) { return call("createGuide", [opts]); },
    createDocument: function (opts) { return call("createDocument", [opts]); },
    selectionBounds: function () { return impl && impl.selectionBounds ? impl.selectionBounds() : null; },
    activeLayer: function () { return impl && impl.activeLayer ? impl.activeLayer() : null; },
    setBlendMode: function (id, mode) { return call("setBlendMode", [id, mode]); },
    setOpacity: function (id, value) { return call("setOpacity", [id, value]); },
    deleteLayer: function (id) { return call("deleteLayer", [id]); },
    saveAs: function (opts) { return call("saveAs", [opts]); },
    notify: function (msg) { if (impl && impl.notify) impl.notify(msg); },
    modal: function (label, fn) { return impl && impl.modal ? impl.modal(label, fn) : fn(); }
  };

  return api;
});
