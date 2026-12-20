/* ARTISAN — error types and a single place that turns a failure into a message
   the user can read, without hiding what happened. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else { root.ARTISAN = root.ARTISAN || {}; root.ARTISAN.errors = factory(); }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  function ArtisanError(code, message, detail) {
    this.name = "ArtisanError";
    this.code = code || "artisan/error";
    this.message = message || "حدث خطأ غير متوقع";
    this.detail = detail || null;
    this.stack = (new Error(this.message)).stack;
  }
  ArtisanError.prototype = Object.create(Error.prototype);
  ArtisanError.prototype.constructor = ArtisanError;

  var CODES = {
    NO_DOCUMENT: "artisan/no-document",
    NO_SELECTION: "artisan/no-selection",
    NOT_SUPPORTED: "artisan/not-supported",
    OFFLINE_BLOCKED: "artisan/offline-blocked",
    PERMISSION: "artisan/permission",
    IO: "artisan/io",
    CANCELLED: "artisan/cancelled",
    VALIDATION: "artisan/validation"
  };

  function fail(code, message, detail) { throw new ArtisanError(code, message, detail); }

  function guard(fn, fallback) {
    return function () {
      try { return fn.apply(this, arguments); }
      catch (err) {
        var e = err instanceof ArtisanError ? err : new ArtisanError("artisan/unexpected", String(err && err.message || err), err);
        if (fallback) return fallback(e);
        throw e;
      }
    };
  }

  function userMessage(err) {
    if (!err) return "حدث خطأ غير متوقع";
    if (err instanceof ArtisanError) return err.message;
    return String(err.message || err);
  }

  return { ArtisanError: ArtisanError, CODES: CODES, fail: fail, guard: guard, userMessage: userMessage };
});
