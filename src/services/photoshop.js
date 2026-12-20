/* ARTISAN — the one door to Photoshop.
   Everything above this file talks to this interface only, which is what lets
   the same code run against a real document (ps-uxp) or the local simulator
   used by the browser preview and the automated tests. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(require("../core/log.js"), require("../core/errors.js"));
  else { root.ARTISAN = root.ARTISAN || {}; root.ARTISAN.photoshop = factory(root.ARTISAN.log, root.ARTISAN.errors); }
})(typeof globalThis !== "undefined" ? globalThis : this, function (log, errors) {
  "use strict";

  var impl = null, kind = "simulator", degraded = false;
  var chain = Promise.resolve();
  var G = typeof globalThis !== "undefined" ? globalThis : this;

  function simulatorModule() {
    if (typeof module === "object" && module.exports && typeof require === "function") return require("./simulator.js");
    return G.ARTISAN && G.ARTISAN.simulator;
  }

  /* the <script> tag in index.html already built the real backend as
     ARTISAN.psUxp. A relative require() does not resolve the same way inside a
     UXP panel, so the loaded global always wins and require() is only a
     fallback for other hosts. */
  function realModule() {
    if (G.ARTISAN && G.ARTISAN.psUxp) return G.ARTISAN.psUxp;
    try { if (typeof require === "function") return require("./ps-uxp.js"); } catch (e) { return null; }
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
    impl = null;
    degraded = false;
    if (kind === "uxp") {
      impl = realModule();
      if (!impl) {
        /* Photoshop is here but the real backend is not: never pretend quietly */
        kind = "simulator";
        degraded = true;
        log.error("photoshop", "فوتوشوب موجود لكن الواجهة الحقيقية لم تُحمَّل — يعمل المحاكي المحلي");
      }
    }
    if (!impl) { impl = simulatorModule(); kind = "simulator"; }
    if (!impl) throw new Error("تعذّر تحميل محرك المستند المحلي");
    log.info("photoshop", "backend=" + kind + (degraded ? " (degraded)" : ""));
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

  /* One queue for every document mutation. A call that creates the document
     finishes before the call that inserts into it, so pressing "insert" with no
     document open cannot race the document creation any more. */
  function enqueue(task) {
    var run = chain.then(task, task);
    chain = run.then(function () {}, function () {});
    return run.then(function (value) { return value; }, function (err) {
      var msg = (err && err.message) || String(err);
      log.error("photoshop", msg);
      if (api.onError) { try { api.onError(msg); } catch (e) {} }
      return { ok: false, error: msg };
    });
  }

  function ensureDoc(opts) {
    if (impl && impl.getDocument && impl.getDocument()) return Promise.resolve(impl.getDocument());
    return Promise.resolve(call("createDocument", [opts || {}])).then(function () { return impl.getDocument(); });
  }

  var api = {
    init: init,
    backend: backend,
    onError: null,
    isPhotoshop: function () { return (impl ? kind : init()) === "uxp"; },
    isDegraded: function () { if (!impl) init(); return degraded; },
    capabilities: function () { return impl ? impl.capabilities() : {}; },
    hasDocument: function () { return !!(impl && impl.getDocument && impl.getDocument()); },
    getDocument: function () { return impl && impl.getDocument ? impl.getDocument() : null; },
    listLayers: function () { return impl && impl.listLayers ? impl.listLayers() : []; },
    activeLayer: function () { return impl && impl.activeLayer ? impl.activeLayer() : null; },
    selectionBounds: function () { return impl && impl.selectionBounds ? impl.selectionBounds() : null; },
    notify: function (msg) { if (impl && impl.notify) impl.notify(msg); },
    modal: function (label, fn) { return impl && impl.modal ? impl.modal(label, fn) : fn(); },

    createDocument: function (opts) {
      return enqueue(function () { return call("createDocument", [opts]); });
    },
    createPixelLayer: function (buf, opts) {
      return enqueue(function () {
        return ensureDoc().then(function () { return call("createPixelLayer", [buf, opts]); });
      });
    },
    createTextLayer: function (opts) {
      return enqueue(function () {
        return ensureDoc().then(function () { return call("createTextLayer", [opts]); });
      });
    },
    createGuide: function (opts) {
      return enqueue(function () {
        return ensureDoc().then(function () { return call("createGuide", [opts]); });
      });
    },
    applyToActiveLayer: function (fn, opts) {
      return enqueue(function () { return call("applyToActiveLayer", [fn, opts]); });
    },
    setBlendMode: function (id, mode) {
      return enqueue(function () { return call("setBlendMode", [id, mode]); });
    },
    setOpacity: function (id, value) {
      return enqueue(function () { return call("setOpacity", [id, value]); });
    },
    deleteLayer: function (id) {
      return enqueue(function () { return call("deleteLayer", [id]); });
    },
    saveAs: function (opts) {
      return enqueue(function () { return call("saveAs", [opts]); });
    }
  };

  return api;
});
