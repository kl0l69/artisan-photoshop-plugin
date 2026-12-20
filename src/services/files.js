/* ARTISAN — files in and out. Everything stays on the machine: exports go to
   a folder the user picks (UXP) or the browser download folder, imports come
   from the user's own file picker. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(require("../core/log.js"), require("../core/errors.js"));
  else { root.ARTISAN = root.ARTISAN || {}; root.ARTISAN.files = factory(root.ARTISAN.log, root.ARTISAN.errors); }
})(typeof globalThis !== "undefined" ? globalThis : this, function (log, errors) {
  "use strict";

  function isUxp() {
    try { return typeof require === "function" && !!require("uxp").storage; } catch (e) { return false; }
  }

  function isBrowser() { return typeof document !== "undefined" && typeof Blob !== "undefined"; }

  function bytesToBase64(bytes) {
    if (typeof Buffer !== "undefined") return Buffer.from(bytes).toString("base64");
    var s = "", chunk = 0x8000;
    for (var i = 0; i < bytes.length; i += chunk) {
      s += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    }
    return btoa(s);
  }

  function base64ToBytes(b64) {
    if (typeof Buffer !== "undefined") return new Uint8Array(Buffer.from(b64, "base64"));
    var bin = atob(b64), out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  function dataUrl(mime, bytes) { return "data:" + mime + ";base64," + bytesToBase64(bytes); }

  var cachedFolder = null;

  /* the batch queue needs one folder for the whole run, not a picker per file */
  async function pickFolder() {
    if (cachedFolder) return cachedFolder;
    if (!isUxp()) return null;
    var uxpfs = require("uxp").storage.localFileSystem;
    cachedFolder = await uxpfs.getFolder();
    return cachedFolder;
  }

  function forgetFolder() { cachedFolder = null; }

  async function saveBinaryTo(folder, name, bytes) {
    if (!folder) return saveBinary(name, bytes, "image/png");
    var file = await folder.createFile(name, { overwrite: true });
    await file.write(bytes.buffer ? bytes.buffer.slice(bytes.byteOffset || 0, (bytes.byteOffset || 0) + bytes.byteLength) : bytes,
      { format: require("uxp").storage.formats.binary });
    return { ok: true, path: file.nativePath || file.name, name: name };
  }

  async function saveBinary(name, bytes, mime) {
    if (isUxp()) {
      var uxpfs = require("uxp").storage.localFileSystem;
      var folder = await uxpfs.getFolder();
      if (!folder) return { ok: false, reason: "cancelled" };
      var file = await folder.createFile(name, { overwrite: true });
      await file.write(bytes.buffer ? bytes.buffer.slice(bytes.byteOffset || 0, (bytes.byteOffset || 0) + bytes.byteLength) : bytes, { format: require("uxp").storage.formats.binary });
      return { ok: true, path: file.nativePath || file.name, name: name };
    }
    if (isBrowser()) {
      var blob = new Blob([bytes], { type: mime || "application/octet-stream" });
      var url = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = url; a.download = name;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
      return { ok: true, path: name, name: name, url: url };
    }
    var nodeFs = require("fs");
    var os = require("os"), path = require("path");
    var target = path.join(os.tmpdir(), name);
    nodeFs.writeFileSync(target, Buffer.from(bytes));
    return { ok: true, path: target, name: name };
  }

  async function saveText(name, text, mime) {
    var bytes = typeof TextEncoder !== "undefined" ? new TextEncoder().encode(text) : new Uint8Array(Buffer.from(text, "utf8"));
    return saveBinary(name, bytes, mime || "text/plain;charset=utf-8");
  }

  async function saveJson(name, obj) { return saveText(name, JSON.stringify(obj, null, 2), "application/json"); }

  async function pickFile(accept) {
    if (isUxp()) {
      var uxpfs = require("uxp").storage.localFileSystem;
      var types = accept === "image" ? [require("uxp").storage.fileTypes.images, require("uxp").storage.fileTypes.png]
        : accept === "json" ? [require("uxp").storage.fileTypes.json] : undefined;
      var file = await uxpfs.getFileForOpening({ types: types });
      if (!file) return null;
      var data = await file.read({ format: accept === "image" ? require("uxp").storage.formats.binary : require("uxp").storage.formats.utf8 });
      return { name: file.name, data: data, path: file.nativePath };
    }
    if (isBrowser()) {
      return new Promise(function (resolve) {
        var input = document.createElement("input");
        input.type = "file";
        if (accept === "image") input.accept = "image/*";
        if (accept === "json") input.accept = ".json,application/json";
        input.onchange = function () {
          var f = input.files && input.files[0];
          if (!f) return resolve(null);
          var reader = new FileReader();
          reader.onload = function () { resolve({ name: f.name, data: reader.result, size: f.size }); };
          if (accept === "image") reader.readAsDataURL(f); else reader.readAsText(f);
        };
        input.click();
      });
    }
    errors.fail(errors.CODES.NOT_SUPPORTED, "اختيار الملفات غير متاح في هذه البيئة");
  }

  return { isUxp: isUxp, isBrowser: isBrowser, bytesToBase64: bytesToBase64, base64ToBytes: base64ToBytes,
    dataUrl: dataUrl, saveBinary: saveBinary, saveText: saveText, saveJson: saveJson, pickFile: pickFile, pickFolder: pickFolder, forgetFolder: forgetFolder, saveBinaryTo: saveBinaryTo };
});
