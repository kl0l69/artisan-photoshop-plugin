/* ARTISAN — application shell: module registry, router, sidebar, palette,
   status bar, theme and the shared step executor used by assistant/workflow. */
(function () {
  "use strict";
  var A = window.ARTISAN;
  var D = A.dom, C = A.controls, UI = A.ui, I = A.icons;

  A.VERSION = "1.1.6";
  var modules = [];
  var byId = {};
  var current = null;
  var THEMES = [
    { id: "midnight", ar: "منتصف الليل", family: "dark", swatch: ["#0d0f12", "#5b8cff"] },
    { id: "graphite", ar: "جرافيت", family: "dark", swatch: ["#141516", "#8f9aa6"] },
    { id: "nord", ar: "نورد", family: "dark", swatch: ["#22262e", "#88c0d0"] },
    { id: "light", ar: "نهاري", family: "light", swatch: ["#f4f6fa", "#2f6bff"] },
    { id: "sand", ar: "رملي", family: "light", swatch: ["#f6f1e7", "#b4691f"] }
  ];
  var ACCENTS = [
    { id: "blue", ar: "أزرق" }, { id: "violet", ar: "بنفسجي" },
    { id: "teal", ar: "فيروزي" }, { id: "amber", ar: "كهرماني" }
  ];
  var CONTACT = { name: "arsinek", url: "https://github.com/kl0l69", label: "github.com/kl0l69" };
  A.THEMES = THEMES;
  A.ACCENTS = ACCENTS;
  A.CONTACT = CONTACT;
  var state = { theme: "midnight", accent: "blue", lang: "ar", view: "dashboard" };

  /* registry lives in core/modules.js so modules can register before app.js */
  modules = A.modules.list();
  byId = {};
  modules.forEach(function (m) { byId[m.id] = m; });

  var GROUP_LABEL = { create: "إنشاء", refine: "تحسين", deliver: "تسليم", system: "النظام" };
  var GROUP_ORDER = ["create", "refine", "deliver", "system"];

  function recent(item) {
    A.storage.get("recent", []).then(function (list) {
      list = list || [];
      list.unshift({ title: item.title, kind: item.kind, at: Date.now() });
      A.storage.set("recent", list.slice(0, 20));
    });
  }

  function setStatus(text, kind) {
    var t = D.qs("#statusOpText");
    if (t) t.textContent = text;
    var dot = D.qs("#docState .dot");
    if (dot) dot.className = "dot dot--" + (kind || "idle");
  }

  function refreshDocState() {
    var doc = A.photoshop.getDocument();
    var text = D.qs("#docStateText");
    var dot = D.qs("#docState .dot");
    if (doc) {
      if (text) text.textContent = doc.name + " · " + doc.width + "×" + doc.height;
      if (dot) dot.className = "dot dot--ok";
    } else {
      if (text) text.textContent = "لا يوجد مستند";
      if (dot) dot.className = "dot dot--idle";
    }
    var sel = D.qs("#statusSel");
    if (sel) sel.textContent = doc ? doc.layerCount + " طبقة" : "0 عنصر";
    var data = D.qs("#statusDataText");
    if (data) data.textContent = A.photoshop.isPhotoshop() ? "فوتوشوب" : "محلي";
  }

  function buildSidebar() {
    var nav = D.qs("#sidebar");
    D.clear(nav);
    GROUP_ORDER.forEach(function (g) {
      var items = modules.filter(function (m) { return m.group === g; });
      if (!items.length) return;
      nav.appendChild(D.el("div", { class: "nav__group" }, [
        D.el("span", { class: "nav__label", text: GROUP_LABEL[g] }),
        D.el("div", { class: "nav__items" }, items.map(function (m) {
          var b = D.el("button", { class: "nav__item" + (m.id === state.view ? " is-active" : ""), type: "button",
            "data-view": m.id, title: m.ar }, [
            D.el("span", { class: "nav__ico", "data-icon": m.icon }),
            D.el("span", { class: "nav__text", text: m.ar })
          ]);
          b.addEventListener("click", function () { go(m.id); });
          return b;
        }))
      ]));
    });
    I.paint(nav);
  }

  function go(id) {
    var demo = false;
    var q = id.indexOf("?");
    if (q > 0) { demo = id.slice(q + 1).indexOf("demo") >= 0; id = id.slice(0, q); }
    ctx.demo = demo;
    var mod = byId[id];
    if (!mod) return;
    state.view = id;
    if (window.location && window.location.hash !== "#" + id && !demo) {
      try { history.replaceState(null, "", "#" + id); } catch (e) { window.location.hash = id; }
    }
    var view = D.qs("#view");
    D.clear(view);
    D.qsa(".nav__item").forEach(function (b) { b.classList.toggle("is-active", b.getAttribute("data-view") === id); });
    var insp = D.qs("#inspector");
    D.clear(insp);
    setStatus("جارٍ الفتح: " + mod.ar, "busy");
    var result = A.sandbox.run(mod.id, function () { mod.mount(view, ctx); });
    if (result.ok) {
      setStatus("جاهز", "ok");
    } else {
      /* the failure stays inside this module: the rest of the plugin keeps working */
      D.clear(view);
      view.appendChild(D.el("div", { class: "boundary" }, [
        UI.empty("تعذّر تحميل الوحدة", String(result.error && result.error.message || result.error), "x"),
        C.button({ label: "إعادة المحاولة", icon: "refresh", variant: "primary", onClick: function () { go(id); } })
      ]));
      setStatus("خطأ في " + mod.ar, "error");
    }
    var cap = A.capabilities ? A.capabilities.evaluate(mod.id) : null;
    if (cap) {
      insp.appendChild(D.el("div", { class: "insp insp--compat" }, [
        D.el("h4", { class: "insp__title", text: "التوافق في هذه البيئة" }),
        D.el("div", { class: "insp__row" }, [
          D.el("span", { text: "الحالة" }),
          D.el("strong", { text: cap.statusAr || cap.status })
        ]),
        cap.note ? D.el("p", { class: "insp__note", text: cap.note }) : null,
        A.sandbox.status(mod.id) && A.sandbox.status(mod.id).failures
          ? D.el("p", { class: "insp__note", text: "إخفاقات مسجّلة: " + A.sandbox.status(mod.id).failures })
          : null
      ]));
      I.paint(insp);
    }
    I.paint(document.body);
    if (window.innerWidth < 900) document.body.classList.remove("sidebar-open");
  }

  /* the executor shared by the assistant and the workflow builder */
  async function executeStep(step) {
    var ps = A.photoshop;
    if (!ps.hasDocument()) ps.createDocument({ width: 1600, height: 1200, name: "ARTISAN-Work" });
    var doc = ps.getDocument();
    switch (step.module + "." + step.action) {
      case "shadows.apply": {
        var shape = A.raster.buffer(400, 400);
        A.raster.fillPolygon(shape, A.svg.parsePath(A.svg.roundedRect(80, 80, 240, 240, 28)), 124, 196, 255, 1);
        var out = A.shadows.apply(shape, step.args);
        var canvas = A.raster.buffer(doc.width, doc.height);
        A.raster.draw(canvas, out, Math.round((doc.width - out.w) / 2), Math.round((doc.height - out.h) / 2), 1);
        ps.createPixelLayer(canvas, { name: "ظل: " + (step.args.kind || "drop") });
        return { ok: true, kind: step.args.kind };
      }
      case "textures.apply": {
        var tex = A.textures.generate({ type: step.args.type || "grain", size: Math.min(doc.width, 1600),
          intensity: step.args.intensity == null ? 45 : step.args.intensity, seed: 7, color: "#ffffff" });
        ps.createPixelLayer(tex, { name: "ملمس: " + step.args.type, blendMode: "overlay", opacity: 80 });
        return { ok: true, type: step.args.type };
      }
      case "color.look": {
        var look = A.grades.lookById(step.args.look || "cinematic");
        var controls = Object.assign({}, look ? look.c : {});
        var lut = A.grades.buildLUT(controls).lut;
        var res = ps.applyToActiveLayer(function (buf) {
          A.grades.applyToBuffer(buf.data, lut, controls);
          return buf;
        }, { label: "ARTISAN: لوك" });
        if (!res || !res.ok) throw new Error("لا توجد طبقة قابلة للتعديل");
        return { ok: true, look: step.args.look };
      }
      case "composition.guides": {
        var layer = A.raster.buffer(doc.width, doc.height);
        var w = doc.width, h = doc.height, type = step.args.type || "thirds";
        var lines = [];
        if (type === "thirds") lines = [[w / 3, 0, w / 3, h], [2 * w / 3, 0, 2 * w / 3, h], [0, h / 3, w, h / 3], [0, 2 * h / 3, w, 2 * h / 3]];
        else if (type === "golden") lines = [[w * 0.618, 0, w * 0.618, h], [0, h * 0.618, w, h * 0.618]];
        else if (type === "safe") { var m = Math.round(w * 0.05); lines = [[m, m, w - m, m], [w - m, m, w - m, h - m], [w - m, h - m, m, h - m], [m, h - m, m, m]]; }
        else lines = [[w / 2, 0, w / 2, h], [0, h / 2, w, h / 2]];
        lines.forEach(function (l) { A.raster.strokeLine(layer, l[0], l[1], l[2], l[3], 2, 120, 200, 255, 0.85); });
        ps.createPixelLayer(layer, { name: "أدلة: " + type, opacity: 55 });
        return { ok: true, type: type };
      }
      case "typography.justify": {
        var text = "التصميم الجيد يعمل بوضوح وسهولة لكل مستخدم";
        var measure = function (s) { return s.length * 22; };
        var just = A.arabic.justifyKashida(text, 900, measure, { maxPerSlot: 4 });
        ps.createTextLayer({ text: just.text, font: "Cairo", size: 44, color: "#f2f5fa", direction: "rtl", align: "right" });
        return { ok: true, added: just.added, width: just.achieved };
      }
      case "qc.run": {
        var report = A.qc.run(doc, { layers: ps.listLayers() });
        return { ok: true, verdict: report.verdict, fails: report.fails, warns: report.warns };
      }
      case "export.run": {
        var preset = A.exporter.preset(step.args.preset || "ig-post");
        var src = ps.backend().api.composite ? ps.backend().api.composite() : null;
        if (!src) throw new Error("لا يمكن قراءة المستند للتصدير");
        var sized = A.exporter.resize(src, preset.width, preset.height, "cover");
        var enc = await A.exporter.encode(sized, preset.format, {});
        if (enc.error) throw new Error(enc.error);
        var bytes = enc.bytes || A.files.base64ToBytes(enc.base64);
        var saved = await A.files.saveBinary("artisan-" + preset.id + "." + preset.format, bytes, enc.mime);
        return { ok: true, preset: preset.id, path: saved.path };
      }
      default:
        throw new Error("خطوة غير مدعومة: " + step.module + "." + step.action);
    }
  }

  var ctx = {
    get ps() { return A.photoshop; },
    storage: A.storage,
    ui: UI, ctl: C, dom: D, log: A.log,
    recent: recent,
    executeStep: executeStep,
    go: go,
    rerender: function () { go(state.view); },
    setTheme: setTheme,
    setAccent: setAccent,
    cycleTheme: cycleTheme,
    themes: THEMES,
    accents: ACCENTS,
    contact: CONTACT,
    openExternal: openExternal,
    inspector: function (node) { var i = D.qs("#inspector"); D.clear(i); if (node) i.appendChild(node); },
    status: setStatus,
    fontInstalled: function (family) {
      /* a family counts as installed only when it measures differently from the
         fallback: document.fonts.check alone reports true for missing families */
      try {
        var c = document.createElement("canvas").getContext("2d");
        var probe = "mmmlliiWQ@#%أبجد";
        c.font = "40px monospace";
        var base = c.measureText(probe).width;
        c.font = "40px '" + family + "', monospace";
        var withFamily = c.measureText(probe).width;
        return Math.abs(base - withFamily) > 0.5;
      } catch (e) { return null; }
    },
    theme: state.theme
  };
  A.ctx = ctx;

  function themeFamily(theme) {
    for (var i = 0; i < THEMES.length; i++) if (THEMES[i].id === theme) return THEMES[i].family;
    return "dark";
  }

  function paintBrand() {
    var host = document.getElementById("brandLogo");
    if (host && A.brand) host.innerHTML = A.brand.logo(26);
  }

  function setTheme(theme) {
    state.theme = theme;
    ctx.theme = theme;
    document.documentElement.setAttribute("data-theme", theme);
    A.storage.set("settings", { theme: theme, accent: state.accent, lang: state.lang });
    var btn = D.qs("#btnTheme .ico");
    if (btn) {
      btn.setAttribute("data-icon", themeFamily(theme) === "dark" ? "moon" : "sun");
      btn.setAttribute("data-painted", "0");
      I.paint(btn);
    }
  }

  function setAccent(accent) {
    state.accent = accent;
    ctx.accent = accent;
    document.documentElement.setAttribute("data-accent", accent);
    A.storage.set("settings", { theme: state.theme, accent: accent, lang: state.lang });
  }

  /* next theme in the ring; keeps the header button useful with one click */
  function cycleTheme() {
    var i = 0;
    for (var k = 0; k < THEMES.length; k++) if (THEMES[k].id === state.theme) i = k;
    var next = THEMES[(i + 1) % THEMES.length];
    setTheme(next.id);
    UI.toast("المظهر: " + next.ar, "ok", 1600);
  }

  /* links open in the real browser; the panel itself never makes a request */
  function openExternal(url) {
    try {
      if (typeof require === "function") {
        var shell = require("uxp").shell;
        if (shell && shell.openExternal) { shell.openExternal(url); return true; }
      }
    } catch (e) { /* not inside UXP */ }
    try { window.open(url, "_blank", "noopener,noreferrer"); return true; }
    catch (e2) { return false; }
  }

  /* command palette */
  function openPalette() {
    var overlay = D.qs("#overlay");
    var input = D.qs("#paletteInput");
    var list = D.qs("#paletteList");
    overlay.hidden = false;
    input.value = "";
    input.focus();
    function paintList(q) {
      D.clear(list);
      var items = modules.filter(function (m) { return !q || m.ar.indexOf(q) >= 0 || m.id.indexOf(q.toLowerCase()) >= 0; });
      if (!items.length) { list.appendChild(UI.empty("لا نتائج", "جرّب اسم أداة آخر", "search")); return; }
      items.forEach(function (m) {
        var row = D.el("button", { class: "palette__item", type: "button" }, [
          D.el("span", { class: "ico", "data-icon": m.icon }),
          D.el("span", { text: m.ar }),
          D.el("span", { class: "palette__hint", text: GROUP_LABEL[m.group] || "" })
        ]);
        row.addEventListener("click", function () { close(); go(m.id); });
        list.appendChild(row);
      });
      I.paint(list);
    }
    function close() { overlay.hidden = true; }
    input.oninput = function () { paintList(input.value.trim()); };
    input.onkeydown = function (e) { if (e.key === "Escape") close(); };
    overlay.onclick = function (e) { if (e.target === overlay) close(); };
    paintList("");
  }

  function bindHeader() {
    D.qs("#btnSidebar").addEventListener("click", function () { document.body.classList.toggle("sidebar-open"); });
    D.qs("#btnTheme").addEventListener("click", function (e) {
      if (e.shiftKey) { cycleTheme(); return; }
      var next = themeFamily(state.theme) === "dark" ? "light" : "midnight";
      setTheme(next);
      UI.toast("المظهر: " + (next === "light" ? "نهاري" : "منتصف الليل"), "ok", 1400);
    });
    D.qs("#btnTheme").addEventListener("contextmenu", function (e) { e.preventDefault(); cycleTheme(); });
    D.qs("#btnSearch").addEventListener("click", openPalette);
    D.qs("#btnSettings").addEventListener("click", function () { go("settings"); });
    D.qs("#btnHelp").addEventListener("click", function () {
      UI.modal({ title: "ARTISAN — مساعدة سريعة", body: D.el("div", { class: "help" }, [
        D.el("p", { text: "كل أداة في الإضافة تنفّذ عملًا حقيقيًا داخل فوتوشوب أو داخل المعاينة المحلية." }),
        D.el("ul", {}, [
          D.el("li", { text: "لوحة الأوامر: Ctrl+K أو زر البحث." }),
          D.el("li", { text: "التبديل بين المظهر الداكن والفاتح من زر القمر/الشمس." }),
          D.el("li", { text: "الإضافة لا تتصل بالإنترنت ولا تجمع أي بيانات." }),
          D.el("li", { text: "مصفوفة الميزات في الإعدادات تبيّن ما نُفّذ وما تعذّر تنفيذه وسببه." })
        ])
      ]), actions: [{ label: "إغلاق", value: true }] });
    });
    document.addEventListener("keydown", function (e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); openPalette(); }
      if (e.key === "Escape") { var o = D.qs("#overlay"); if (o) o.hidden = true; var m = D.qs("#modal"); if (m) m.hidden = true; }
    });
  }

  async function boot() {
    A.photoshop.init();
    /* a failed document operation is reported, not swallowed */
    A.photoshop.onError = function (msg) { UI.toast("فوتوشوب: " + msg, "warn", 5000); };
    if (A.photoshop.isDegraded && A.photoshop.isDegraded()) {
      if (window.ARTISAN_BOOT_ERROR) {
        window.ARTISAN_BOOT_ERROR("Photoshop API is present but ps-uxp.js did not load. " +
          "ARTISAN is running the local simulator: the panel works, the document will not change.");
      }
    }
    var saved = await A.storage.get("settings", { theme: "midnight", accent: "blue", lang: "ar" });
    state.theme = saved.theme === "dark" ? "midnight" : (saved.theme || "midnight");
    state.accent = saved.accent || "blue";
    state.lang = saved.lang || "ar";
    /* ?theme=…&accent=… is used only to capture documentation screenshots */
    try {
      var qp = new URLSearchParams(window.location.search || "");
      if (qp.get("theme")) state.theme = qp.get("theme");
      if (qp.get("accent")) state.accent = qp.get("accent");
    } catch (e) { /* older host without URLSearchParams */ }
    setAccent(state.accent);
    paintBrand();
    A.i18n.setLocale(state.lang);
    document.documentElement.dir = A.i18n.dir();
    document.documentElement.lang = state.lang;
    setTheme(state.theme);
    buildSidebar();
    bindHeader();
    refreshDocState();
    var ver = D.qs("#statusVer");
    if (ver) ver.textContent = "v" + (A.VERSION || "1.1.5");
    var wanted = (window.location.hash || "").replace("#", "");
    var base = wanted.split("?")[0];
    go(byId[base] ? wanted : "dashboard");
    setInterval(refreshDocState, 2500);
    A.log.info("app", "ARTISAN بدأ — " + A.modules.list().length + " وحدة");
    window.ARTISAN_READY = true;
  }

  A.boot = boot;
})();
