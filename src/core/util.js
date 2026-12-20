/* ARTISAN — small shared helpers (pure, testable). */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else { root.ARTISAN = root.ARTISAN || {}; root.ARTISAN.util = factory(); }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function round(v, d) { var p = Math.pow(10, d || 0); return Math.round(v * p) / p; }
  function smoothstep(t) { return t * t * (3 - 2 * t); }
  function deg2rad(d) { return (d * Math.PI) / 180; }

  function rng(seed) {
    var a = (seed >>> 0) || 1;
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function hashString(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }

  function uid(prefix) { return (prefix || "id") + "-" + Math.random().toString(36).slice(2, 9); }

  function escapeHtml(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function fmtBytes(n) {
    if (n == null) return "—";
    if (n < 1024) return n + " B";
    if (n < 1024 * 1024) return round(n / 1024, 1) + " KB";
    return round(n / (1024 * 1024), 2) + " MB";
  }

  function fmtNum(n, d) {
    if (n == null || isNaN(n)) return "—";
    var s = round(n, d == null ? 0 : d).toString();
    return s.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  }

  function fmtDuration(ms) {
    if (ms < 1000) return Math.round(ms) + " ms";
    var s = ms / 1000;
    if (s < 60) return round(s, 1) + " s";
    var m = Math.floor(s / 60);
    return m + " m " + Math.round(s % 60) + " s";
  }

  function debounce(fn, wait) {
    var t = null;
    return function () {
      var args = arguments, ctx = this;
      clearTimeout(t);
      t = setTimeout(function () { fn.apply(ctx, args); }, wait || 120);
    };
  }

  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  function pick(obj, keys) {
    var out = {};
    keys.forEach(function (k) { if (obj && obj[k] !== undefined) out[k] = obj[k]; });
    return out;
  }

  function slug(s) {
    return String(s).trim().toLowerCase()
      .replace(/[^\w\u0600-\u06FF-]+/g, "-")
      .replace(/-+/g, "-").replace(/^-|-$/g, "");
  }

  return {
    clamp: clamp, lerp: lerp, round: round, smoothstep: smoothstep, deg2rad: deg2rad,
    rng: rng, hashString: hashString, uid: uid, escapeHtml: escapeHtml,
    fmtBytes: fmtBytes, fmtNum: fmtNum, fmtDuration: fmtDuration,
    debounce: debounce, clone: clone, pick: pick, slug: slug
  };
});
