/* ARTISAN — tiny observable store. State changes go through set(), listeners
   re-render only the slice they asked for. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else { root.ARTISAN = root.ARTISAN || {}; root.ARTISAN.store = factory(); }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  function create(initial) {
    var state = initial || {};
    var subs = [];

    function get(path) {
      if (!path) return state;
      return String(path).split(".").reduce(function (acc, k) { return acc == null ? undefined : acc[k]; }, state);
    }

    function set(path, value) {
      if (typeof path === "object" && path !== null) {
        Object.keys(path).forEach(function (k) { state[k] = path[k]; });
        emit("*");
        return state;
      }
      var parts = String(path).split(".");
      var last = parts.pop();
      var target = parts.reduce(function (acc, k) {
        if (acc[k] == null || typeof acc[k] !== "object") acc[k] = {};
        return acc[k];
      }, state);
      var before = target[last];
      target[last] = value;
      if (before !== value) emit(parts.length ? parts.join(".") : last);
      return state;
    }

    function update(path, fn) { return set(path, fn(get(path))); }

    function emit(key) {
      subs.slice().forEach(function (s) {
        if (s.key === "*" || key === "*" || s.key === key || key.indexOf(s.key + ".") === 0) {
          try { s.fn(get(s.key), state); } catch (e) { if (typeof console !== "undefined") console.error(e); }
        }
      });
    }

    function subscribe(key, fn) {
      var s = { key: key || "*", fn: fn };
      subs.push(s);
      return function () { var i = subs.indexOf(s); if (i >= 0) subs.splice(i, 1); };
    }

    return { get: get, set: set, update: update, subscribe: subscribe, state: function () { return state; } };
  }

  return { create: create };
});
