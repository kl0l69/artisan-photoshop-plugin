/* ARTISAN — shadow and lighting studio. */
(function () {
  "use strict";
  var A = window.ARTISAN, D = A.dom, C = A.controls, UI = A.ui;

  var KINDS = [
    { value: "drop", label: "ظل مسقوط" }, { value: "inner", label: "ظل داخلي" },
    { value: "glow", label: "توهج" }, { value: "long", label: "ظل طويل" },
    { value: "rim", label: "ضوء حافة" }, { value: "cast", label: "ظل أرضي" }, { value: "relight", label: "إضاءة اتجاهية" }
  ];

  function mount(root, ctx) {
    var st = { kind: "drop", angle: 90, distance: 16, blur: 20, spread: 0, opacity: 45, color: "#000000" };
    var preview = D.el("div", { class: "preview" });
    var wrap = D.el("div", { class: "page page--shadows" });

    wrap.appendChild(D.el("header", { class: "page__head" }, [
      D.el("div", {}, [D.el("h1", { class: "page__title", text: "الظل والإضاءة" }),
        D.el("p", { class: "page__sub", text: "سبعة أنواع ظل تُحسب على قناة الشفافية وتُطبَّق كطبقة مستقلة" })]),
      D.el("div", { class: "page__actions" }, [
        C.button({ label: "PNG", icon: "download", onClick: exportPng }),
        C.button({ label: "تطبيق", icon: "plus", variant: "primary", onClick: apply })
      ])
    ]));

    var presets = D.el("div", { class: "presets" });
    A.shadows.PRESETS.forEach(function (p) {
      var b = D.el("button", { class: "preset", type: "button", text: p.ar });
      b.addEventListener("click", function () {
        st = Object.assign({}, st, { angle: p.angle, distance: p.distance, blur: p.blur, spread: p.spread, opacity: p.opacity });
        if (p.id === "glow") st.kind = "glow";
        if (p.id === "long") st.kind = "long";
        if (p.id === "rim") st.kind = "rim";
        sync(); draw();
      });
      presets.appendChild(b);
    });
    wrap.appendChild(UI.section("إعدادات جاهزة", presets));

    var controls = D.el("div", { class: "panel" }, [
      D.el("h4", { class: "panel__title", text: "الضبط" }),
      C.select({ label: "النوع", value: st.kind, options: KINDS, onChange: function (v) { st.kind = v; draw(); } })
    ]);
    var dyn = D.el("div", { class: "dyn" });
    controls.appendChild(dyn);
    var right = D.el("div", { class: "panel" }, [D.el("h4", { class: "panel__title", text: "معاينة" }), preview]);
    wrap.appendChild(D.el("div", { class: "cols" }, [controls, right]));
    root.appendChild(wrap);

    function sync() {
      D.clear(dyn);
      dyn.appendChild(C.slider({ label: "الاتجاه", min: 0, max: 360, value: st.angle, unit: "°", onInput: function (v) { st.angle = v; draw(); } }));
      dyn.appendChild(C.slider({ label: "المسافة", min: 0, max: 80, value: st.distance, onInput: function (v) { st.distance = v; draw(); } }));
      dyn.appendChild(C.slider({ label: "التمويه", min: 0, max: 60, value: st.blur, onInput: function (v) { st.blur = v; draw(); } }));
      dyn.appendChild(C.slider({ label: "الانتشار", min: -20, max: 20, value: st.spread, onInput: function (v) { st.spread = v; draw(); } }));
      dyn.appendChild(C.slider({ label: "الشفافية", min: 0, max: 100, value: st.opacity, unit: "%", onInput: function (v) { st.opacity = v; draw(); } }));
      dyn.appendChild(C.color({ label: "اللون", value: st.color, onInput: function (v) { st.color = v; draw(); } }));
    }

    function shape() {
      var b = A.raster.buffer(260, 260);
      A.raster.fillRect(b, 30, 30, 200, 200, 124, 196, 255, 255);
      A.raster.fillCircle(b, 130, 130, 74, 255, 255, 255, 255);
      A.raster.fillRect(b, 130, 60, 100, 34, 255, 210, 90, 255);
      return b;
    }

    function render() {
      return A.shadows.apply(shape(), { kind: st.kind, angle: st.angle, distance: st.distance,
        blur: st.blur, spread: st.spread, opacity: st.opacity, color: st.color, length: st.distance * 3,
        perspective: 55, width: 4 });
    }

    function draw() {
      var out = render();
      var sheet = A.raster.buffer(out.w, out.h);
      A.raster.clear(sheet, 18, 20, 26, 255);
      A.raster.draw(sheet, out, 0, 0, 1);
      D.clear(preview);
      preview.appendChild(UI.canvasView(sheet));
    }

    function apply() {
      if (!ctx.ps.hasDocument()) ctx.ps.createDocument({ width: 1600, height: 1200 });
      var out = render();
      var doc = ctx.ps.getDocument();
      var canvas = A.raster.buffer(doc.width, doc.height);
      A.raster.draw(canvas, out, Math.round((doc.width - out.w) / 2), Math.round((doc.height - out.h) / 2), 1);
      ctx.ps.createPixelLayer(canvas, { name: "ظل: " + st.kind });
      ctx.recent({ title: "ظل " + st.kind, kind: "الظل" });
      UI.toast("تم تطبيق الظل كطبقة", "ok");
    }

    async function exportPng() {
      var out = render();
      var r = await A.files.saveBinary("artisan-shadow-" + st.kind + ".png", A.png.encode(out.data, out.w, out.h), "image/png");
      UI.toast(r.ok ? "تم التصدير" : "تعذّر التصدير", r.ok ? "ok" : "error");
    }

    ctx.inspector(D.el("div", { class: "insp" }, [
      D.el("h4", { class: "insp__title", text: "الظل" }),
      D.el("div", { class: "insp__row" }, [D.el("span", { text: "النوع" }), D.el("strong", { text: st.kind })]),
      D.el("div", { class: "insp__row" }, [D.el("span", { text: "الاتجاه" }), D.el("strong", { text: st.angle + "°" })]),
      D.el("p", { class: "insp__text", text: "الظل يُحسب من قناة الشفافية للطبقة، فيتبع أي شكل أو شعار دون رسم يدوي." })
    ]));

    sync(); draw();
    A.icons.paint(wrap);
  }

  A.modules.register({ id: "shadows", ar: "الظل والإضاءة", icon: "shadow", group: "refine", mount: mount });
})();
