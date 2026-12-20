/* ARTISAN — fault isolation.
   A module that throws is contained: the error is recorded, the rest of the
   plugin keeps running, and the user can retry the single module. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(require("./log.js"));
  else { root.ARTISAN = root.ARTISAN || {}; root.ARTISAN.sandbox = factory(root.ARTISAN.log); }
})(typeof globalThis !== "undefined" ? globalThis : this, function (log) {
  "use strict";

  var health = {};

  function record(id, ok, error) {
    var h = health[id] || { id: id, attempts: 0, failures: 0, lastError: null, lastOkAt: null };
    h.attempts++;
    if (ok) { h.lastOkAt = new Date().toISOString(); h.lastError = null; }
    else { h.failures++; h.lastError = String(error && error.message || error); }
    health[id] = h;
    return h;
  }

  /* run a module's mount inside a boundary */
  function run(id, fn, ctx) {
    try {
      var out = fn(ctx);
      record(id, true);
      return { ok: true, value: out };
    } catch (err) {
      record(id, false, err);
      log.error("sandbox", "فشل تحميل الوحدة " + id, String(err && err.stack || err));
      return { ok: false, error: err };
    }
  }

  /* wrap an arbitrary operation so a failure never escapes the caller */
  function guard(scope, fn, fallback) {
    return function () {
      try {
        var out = fn.apply(this, arguments);
        record(scope, true);
        return out;
      } catch (err) {
        record(scope, false, err);
        log.warn("sandbox", "عملية فاشلة في " + scope, String(err && err.message || err));
        if (fallback) return fallback(err);
        throw err;
      }
    };
  }

  function status(id) { return health[id] || null; }
  function all() {
    return Object.keys(health).map(function (k) { return health[k]; });
  }
  function reset(id) { if (id) delete health[id]; else health = {}; }
  function isHealthy(id) { var h = health[id]; return !h || !h.lastError; }

  return { run: run, guard: guard, record: record, status: status, all: all, reset: reset, isHealthy: isHealthy };
});
