/* ARTISAN — export and delivery studio. */
(function () {
  "use strict";
  var A = window.ARTISAN, D = A.dom, C = A.controls, UI = A.ui;

  function mount(root, ctx) {
    var st = { preset: "ig-post", format: "png", pattern: "{name}-{w}x{h}", quality: 90, fit: "cover", bg: "#ffffff" };
    var preview = D.el("div", { class: "preview" });
    var info = D.el("div", { class: "export-info" });
    var wrap = D.el("div", { class: "page page--export" });

    wrap.appendChild(D.el("header", { class: "page__head" }, [
      D.el("div", {}, [D.el("h1", { class: "page__title", text: "التصدير والتسليم" }),
        D.el("p", { class: "page__sub", text: "إعدادات منصات جاهزة، مقاسات صحيحة، وأسماء ملفات منظمة" })]),
      D.el("div", { class: "page__actions" }, [
        C.button({ label: "تصدير", icon: "download", variant: "primary", onClick: run })
      ])
    ]));

    var presetsHost = D.el("div", { class: "presets presets--grid" });
    A.exporter.PRESETS.forEach(function (p) {
      var b = D.el("button", { class: "preset preset--card" + (p.id === st.preset ? " is-active" : ""), type: "button" }, [
        D.el("strong", { text: p.ar }),
        D.el("span", { text: p.platform }),
        D.el("span", { class: "preset__dims", text: p.width + "×" + p.height + " @ " + p.dpi })
      ]);
      b.addEventListener("click", function () {
        st.preset = p.id; st.format = p.format;
        D.qsa(".preset", presetsHost).forEach(function (x) { x.classList.remove("is-active"); });
        b.classList.add("is-active");
        draw();
      });
      presetsHost.appendChild(b);
    });

    var controls = D.el("div", { class: "panel" }, [
      D.el("h4", { class: "panel__title", text: "الملف" }),
      C.select({ label: "الصيغة", value: st.format, options: A.exporter.FORMATS.map(function (f) { return { value: f.id, label: f.ar }; }),
        onChange: function (v) { st.format = v; draw(); } }),
      C.select({ label: "نمط الاسم", value: "{name}-{w}x{h}", options: A.exporter.NAME_PATTERNS.map(function (p) { return { value: p.pattern, label: p.ar }; }),
        onChange: function (v) { st.pattern = v; draw(); } }),
      C.select({ label: "ملء الإطار", value: "cover", options: [
        { value: "cover", label: "تغطية" }, { value: "contain", label: "احتواء" }, { value: "stretch", label: "تمديد" }],
        onChange: function (v) { st.fit = v; draw(); } }),
      C.slider({ label: "الجودة", min: 40, max: 100, value: st.quality, onInput: function (v) { st.quality = v; } }),
      C.color({ label: "خلفية JPEG", value: st.bg, onInput: function (v) { st.bg = v; } })
    ]);

    wrap.appendChild(UI.section("إعدادات المنصات", presetsHost));
    wrap.appendChild(D.el("div", { class: "cols" }, [controls, D.el("div", { class: "panel" }, [
      D.el("h4", { class: "panel__title", text: "النتيجة" }), preview, info
    ])]));
    root.appendChild(wrap);

    function source() {
      var doc = ctx.ps.getDocument();
      if (doc && ctx.ps.backend().api.composite) {
        var comp = ctx.ps.backend().api.composite();
        if (comp) return comp;
      }
      var b = A.raster.buffer(800, 600);
      A.raster.linearGradient(b, 0, 0, 800, 600, [[0, 60, 90, 160, 1], [1, 200, 120, 90, 1]]);
      return b;
    }

    function draw() {
      var p = A.exporter.preset(st.preset);
      var src = source();
      var out = A.exporter.resize(src, p.width, p.height, st.fit);
      if (st.format === "jpg") out = A.exporter.flatten(out, st.bg);
      D.clear(preview);
      preview.appendChild(UI.canvasView(out, { cssWidth: "100%" }));
      D.clear(info);
      info.appendChild(UI.kpi("المقاس", p.width + "×" + p.height));
      info.appendChild(UI.kpi("الصيغة", st.format.toUpperCase()));
      info.appendChild(UI.kpi("الحجم التقديري", A.util.fmtBytes(A.exporter.estimateBytes(p.width, p.height, st.format))));
      info.appendChild(UI.kpi("الاسم", A.exporter.filename(st.pattern, { name: "artisan", w: p.width, h: p.height, preset: p.id })));
    }

    async function run() {
      var p = A.exporter.preset(st.preset);
      var src = source();
      var out = A.exporter.resize(src, p.width, p.height, st.fit);
      var enc = await A.exporter.encode(out, st.format, { quality: st.quality, background: st.bg });
      if (enc.error) { UI.toast(enc.error, "warn"); return; }
      var name = A.exporter.filename(st.pattern, { name: "artisan", w: p.width, h: p.height, preset: p.id }) + "." + (st.format === "jpg" ? "jpg" : st.format);
      var bytes = enc.bytes || A.files.base64ToBytes(enc.base64);
      var r = await A.files.saveBinary(name, bytes, enc.mime);
      if (r.ok) {
        ctx.recent({ title: "تصدير " + name, kind: "التصدير" });
        UI.toast("تم التصدير: " + name + " (" + enc.encoder + ")", "ok");
      } else UI.toast("تعذّر الحفظ", "error");
    }

    ctx.inspector(D.el("div", { class: "insp" }, [
      D.el("h4", { class: "insp__title", text: "التصدير" }),
      D.el("div", { class: "insp__row" }, [D.el("span", { text: "الإعداد" }), D.el("strong", { text: st.preset })]),
      D.el("p", { class: "insp__note", text: "PNG يُرمَّز داخل الإضافة. JPEG وWebP يعتمدان على مُرمِّز فوتوشوب أو المتصفح؛ إن غاب أحدهما يظهر تنبيه واضح بدل ملف تالف." })
    ]));

    draw();
    A.icons.paint(wrap);
  }

  A.modules.register({ id: "export", ar: "التصدير", icon: "export", group: "deliver", mount: mount });
})();
