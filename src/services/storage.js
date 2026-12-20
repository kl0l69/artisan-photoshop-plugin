/* ARTISAN — local persistence.
   One async key/value API over three back ends: UXP file storage inside
   Photoshop, localStorage in a browser, an in-memory map in Node tests.
   Records are versioned so an older backup can be migrated forward. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(require("../core/log.js"), require("../core/util.js"));
  else { root.ARTISAN = root.ARTISAN || {}; root.ARTISAN.storage = factory(root.ARTISAN.log, root.ARTISAN.util); }
})(typeof globalThis !== "undefined" ? globalThis : this, function (log, U) {
  "use strict";

  var VERSION = 1;
  var PREFIX = "artisan:";
  var memory = {};
  var mode = null;
  var folderPromise = null;

  function detect() {
    if (mode) return mode;
    try {
      if (typeof require === "function") {
        var uxp = require("uxp");
        if (uxp && uxp.storage) { mode = "uxp"; return mode; }
      }
    } catch (e) { /* not in UXP */ }
    try {
      if (typeof localStorage !== "undefined" && localStorage) { mode = "browser"; return mode; }
    } catch (e2) { /* storage disabled */ }
    mode = "memory";
    return mode;
  }

  async function folder() {
    if (!folderPromise) {
      folderPromise = (async function () {
        var uxpfs = require("uxp").storage.localFileSystem;
        return uxpfs.getDataFolder();
      })();
    }
    return folderPromise;
  }

  function wrap(value) { return JSON.stringify({ version: VERSION, savedAt: new Date().toISOString(), data: value }); }

  function unwrap(text) {
    if (text == null) return null;
    try {
      var obj = JSON.parse(text);
      if (obj && typeof obj === "object" && "data" in obj) return migrate(obj);
      return obj;
    } catch (e) { return null; }
  }

  function migrate(obj) {
    var v = obj.version || 0;
    if (v === VERSION) return obj.data;
    var data = obj.data;
    /* v0 → v1: older backups stored a flat object without a version stamp */
    if (v < 1) {
      if (data && typeof data === "object" && !data.settings && data.theme) {
        data = { settings: data };
      }
      obj.version = 1;
      v = 1;
    }
    if (v < VERSION) log.warn("storage", "ترقية سجل من إصدار " + v + " إلى " + VERSION);
    return data;
  }

  async function get(key, fallback) {
    var m = detect();
    try {
      if (m === "uxp") {
        var f = await (await folder()).getEntry(PREFIX + key + ".json");
        if (!f) return fallback === undefined ? null : fallback;
        var text = await f.read();
        var v = unwrap(text);
        return v == null ? (fallback === undefined ? null : fallback) : v;
      }
      if (m === "browser") {
        var raw = localStorage.getItem(PREFIX + key);
        var val = unwrap(raw);
        return val == null ? (fallback === undefined ? null : fallback) : val;
      }
      var mem = unwrap(memory[key]);
      return mem == null ? (fallback === undefined ? null : fallback) : mem;
    } catch (e) {
      log.warn("storage", "تعذّر قراءة " + key, String(e));
      return fallback === undefined ? null : fallback;
    }
  }

  async function set(key, value) {
    var m = detect();
    var text = wrap(value);
    try {
      if (m === "uxp") {
        var dir = await folder();
        var file = await dir.createFile(PREFIX + key + ".json", { overwrite: true });
        await file.write(text);
      } else if (m === "browser") {
        localStorage.setItem(PREFIX + key, text);
      } else {
        memory[key] = text;
      }
      return true;
    } catch (e) {
      log.error("storage", "تعذّر حفظ " + key, String(e));
      return false;
    }
  }

  async function remove(key) {
    var m = detect();
    try {
      if (m === "uxp") {
        var f = await (await folder()).getEntry(PREFIX + key + ".json");
        if (f) await f.delete();
      } else if (m === "browser") localStorage.removeItem(PREFIX + key);
      else delete memory[key];
      return true;
    } catch (e) { return false; }
  }

  async function keys() {
    var m = detect();
    try {
      if (m === "uxp") {
        var entries = await (await folder()).getEntries();
        return entries.filter(function (e) { return e.name.indexOf(PREFIX) === 0 && /\.json$/.test(e.name); })
          .map(function (e) { return e.name.slice(PREFIX.length, -5); });
      }
      if (m === "browser") {
        var out = [];
        for (var i = 0; i < localStorage.length; i++) {
          var k = localStorage.key(i);
          if (k && k.indexOf(PREFIX) === 0) out.push(k.slice(PREFIX.length));
        }
        return out;
      }
      return Object.keys(memory);
    } catch (e) { return []; }
  }

  async function exportAll() {
    var ks = await keys(), out = {};
    for (var i = 0; i < ks.length; i++) out[ks[i]] = await get(ks[i]);
    return { format: "artisan-backup", version: VERSION, exportedAt: new Date().toISOString(), records: out };
  }

  async function importAll(backup, opts) {
    opts = opts || {};
    if (!backup || !backup.records) throw new Error("ملف النسخة الاحتياطية غير صالح");
    var written = 0;
    var ks = Object.keys(backup.records);
    for (var i = 0; i < ks.length; i++) {
      if (opts.only && opts.only.indexOf(ks[i]) < 0) continue;
      await set(ks[i], backup.records[ks[i]]);
      written++;
    }
    log.info("storage", "استُعيدت " + written + " سجلات");
    return { written: written, version: backup.version || 0 };
  }

  function resetForTests() { memory = {}; mode = null; folderPromise = null; }

  return { VERSION: VERSION, mode: detect, get: get, set: set, remove: remove, keys: keys,
    exportAll: exportAll, importAll: importAll, migrate: migrate, resetForTests: resetForTests };
});
