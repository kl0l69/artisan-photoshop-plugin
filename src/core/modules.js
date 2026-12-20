/* ARTISAN — module registry. Loaded before the modules themselves so each one
   can register its id, label, icon, group and mount function. */
(function (root) {
  "use strict";
  var A = root.ARTISAN = root.ARTISAN || {};
  var list = [], byId = {};

  A.modules = {
    register: function (mod) {
      if (!mod || !mod.id || byId[mod.id]) return;
      list.push(mod);
      byId[mod.id] = mod;
    },
    list: function () { return list.slice(); },
    get: function (id) { return byId[id] || null; },
    count: function () { return list.length; }
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
