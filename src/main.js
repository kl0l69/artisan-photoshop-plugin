/* ARTISAN — entry point. */
(function () {
  "use strict";
  function start() {
    var A = window.ARTISAN;
    if (!A || !A.boot) {
      if (window.ARTISAN_BOOT_ERROR) {
        window.ARTISAN_BOOT_ERROR("ARTISAN did not start: window.ARTISAN.boot is missing. " +
          "A script failed to load or threw before app.js.");
      }
      return;
    }
    A.icons.paint(document.body);
    A.boot().catch(function (err) {
      if (A.log) A.log.error("main", "فشل بدء التشغيل", String(err));
      if (window.ARTISAN_BOOT_ERROR) window.ARTISAN_BOOT_ERROR("Boot failed: " + (err && (err.stack || err.message) || err));
      var view = document.getElementById("view");
      if (view) view.textContent = "تعذّر بدء التشغيل: " + (err && err.message || err);
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
