/* ARTISAN Lite — minimal panel. Proves the UXP bridge: panel opens, a real
   action reaches the document, and any failure is printed instead of swallowed. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var errBox = $("err"), last = $("last");

  function fail(where, e) {
    var msg = where + ": " + (e && (e.message || e) || "unknown");
    errBox.textContent += (errBox.textContent ? "\n" : "") + msg;
    errBox.className = "show";
    last.textContent = "خطأ";
    setLink(false, "خطأ");
  }
  window.addEventListener("error", function (ev) {
    fail("window", ev.message || ev.error || "script error");
  }, true);
  window.addEventListener("unhandledrejection", function (ev) {
    fail("promise", ev.reason || "rejected");
  });

  function setLink(ok, text) {
    $("dot").className = "dot " + (ok ? "ok" : "err");
    $("link").textContent = text;
  }

  var ps = null, uxp = null;
  try { uxp = require("uxp"); } catch (e) { fail("require(uxp)", e); }
  try { ps = require("photoshop"); } catch (e) { fail("require(photoshop)", e); }

  var psVer = "غير متاح", uxpVer = "غير متاح";
  try { psVer = ps.app.version; } catch (e) { fail("app.version", e); }
  try { uxpVer = uxp.versions.uxp; } catch (e) { fail("uxp.versions", e); }
  $("psv").textContent = psVer;
  $("uxpv").textContent = uxpVer;
  $("env").textContent = "PS " + psVer + " · UXP " + uxpVer;
  setLink(true, "متصل");

  function activeDoc() {
    try { return ps.app.documents.length ? ps.app.activeDocument : null; }
    catch (e) { fail("activeDocument", e); return null; }
  }
  function refreshDoc() {
    var d = activeDoc();
    $("doc").textContent = d ? (d.name + " · " + d.layers.length + " طبقة") : "لا يوجد مستند";
    return d;
  }
  refreshDoc();

  function modal(fn, name) {
    if (ps.core && ps.core.executeAsModal) {
      return ps.core.executeAsModal(fn, { commandName: name });
    }
    return fn();
  }

  function addLayer() {
    return modal(async function () {
      var d = activeDoc();
      if (!d) { d = await ps.app.documents.add({ width: 1000, height: 1000, resolution: 72, mode: "RGBColor", fill: "white" }); }
      await ps.action.batchPlay([{
        _obj: "make",
        _target: [{ _ref: "layer" }],
        using: { _obj: "layer", name: "ARTISAN" }
      }], {});
      return d;
    }, "ARTISAN Lite — طبقة");
  }

  function newDoc() {
    return modal(function () {
      return ps.app.documents.add({ width: 1000, height: 1000, resolution: 72, mode: "RGBColor", fill: "white" });
    }, "ARTISAN Lite — مستند");
  }

  function busy(btn, on) { btn.disabled = on; }

  $("btnLayer").addEventListener("click", async function () {
    var b = $("btnLayer"); busy(b, true); last.textContent = "…";
    try {
      var d = await addLayer();
      var doc = refreshDoc();
      last.textContent = "تم: طبقة ARTISAN في " + (doc ? doc.name : d.name);
      setLink(true, "متصل");
    } catch (e) { fail("إضافة الطبقة", e); }
    busy(b, false);
  });

  $("btnDoc").addEventListener("click", async function () {
    var b = $("btnDoc"); busy(b, true); last.textContent = "…";
    try {
      var d = await newDoc();
      refreshDoc();
      last.textContent = "تم: مستند " + d.name;
    } catch (e) { fail("إنشاء المستند", e); }
    busy(b, false);
  });
})();
