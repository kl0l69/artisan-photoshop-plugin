/* ARTISAN — local log ring. Nothing leaves the machine; the log exists so the
   user and the test report can see what the plugin actually did. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else { root.ARTISAN = root.ARTISAN || {}; root.ARTISAN.log = factory(); }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";
  var MAX = 500, entries = [], listeners = [];

  function push(level, scope, message, data) {
    var e = { at: new Date().toISOString(), level: level, scope: scope || "app", message: String(message), data: data || null };
    entries.push(e);
    if (entries.length > MAX) entries.splice(0, entries.length - MAX);
    listeners.forEach(function (fn) { try { fn(e); } catch (x) { /* listener errors never break logging */ } });
    if (level === "error" && typeof console !== "undefined" && console.error) console.error("[ARTISAN]", scope, message, data || "");
    return e;
  }

  function subscribe(fn) { listeners.push(fn); return function () { var i = listeners.indexOf(fn); if (i >= 0) listeners.splice(i, 1); }; }

  return {
    debug: function (s, m, d) { return push("debug", s, m, d); },
    info: function (s, m, d) { return push("info", s, m, d); },
    warn: function (s, m, d) { return push("warn", s, m, d); },
    error: function (s, m, d) { return push("error", s, m, d); },
    all: function () { return entries.slice(); },
    recent: function (n) { return entries.slice(-(n || 40)); },
    clear: function () { entries.length = 0; },
    subscribe: subscribe,
    export: function () { return entries.map(function (e) { return e.at + " [" + e.level + "] " + e.scope + ": " + e.message; }).join("\n"); }
  };
});
