/* ARTISAN — entry point. */
(function () {
  "use strict";
  function start() {
    var A = window.ARTISAN;
    if (!A || !A.boot) return;
    A.icons.paint(document.body);
    A.boot().catch(function (err) {
      if (A.log) A.log.error("main", "فشل بدء التشغيل", String(err));
      var view = document.getElementById("view");
      if (view) view.textContent = "تعذّر بدء التشغيل: " + (err && err.message || err);
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
