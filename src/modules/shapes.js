/* ARTISAN — shape, vector and pattern generator. */
(function () {
  "use strict";
  var A = window.ARTISAN, D = A.dom, C = A.controls, UI = A.ui;

  var SHAPES = [
    { id: "polygon", ar: "مضلّع" }, { id: "star", ar: "نجمة" }, { id: "burst", ar: "انفجار" },
    { id: "blob", ar: "عضوي" }, { id: "rounded", ar: "مستطيل" }, { id: "grid", ar: "شبكة" }, { id: "dots", ar: "نقاط" }
  ];

  function mount(root, ctx) {
    var st = { shape: "star", size: 480, sides: 5, inner: 0.45, rot: -90, complexity: 4, seed: 7,
      fill: "#7cc4ff", pattern: "checkerboard", pscale: 24, pthick: 2, pangle: 0, pcolor: "#e9edf4", pbg: "#141821" };
    var preview = D.el("div", { class: "preview" });
    var wrap = D.el("div", { class: "page page--shapes" });

    wrap.appendChild(D.el("header", { class: "page__head" }, [
      D.el("div", {}, [D.el("h1", { class: "page__title", text: "الأشكال والأنماط" }),
        D.el("p", { class: "page__sub", text: "مسارات متجهة تُصدَّر SVG أو تُرسم كطبقة بكسل" })]),
      D.el("div", { class: "page__actions" }, [
        C.button({ label: "SVG", icon: "download", onClick: exportSvg }),
        C.button({ label: "PNG", icon: "download", onClick: exportPng }),
        C.button({ label: "إدراج", icon: "plus", variant: "primary", onClick: apply })
      ])
    ]));

    var left = D.el("div", { class: "panel" });
    var right = D.el("div", { class: "panel" });

    left.appendChild(C.chips({ items: SHAPES.map(function (s) { return { label: s.ar, value: s.id, active: s.id === st.shape }; }),
      single: true, onChange: function (v) { st.shape = v; syncControls(); draw(); } }));

    var paramsHost = D.el("div", { class: "params" });
    left.appendChild(paramsHost);

    right.appendChild(D.el("div", { class: "panel__title", text: "معاينة" }));
    right.appendChild(preview);

    var patternHost = D.el("div", { class: "panel" });
    patternHost.appendChild(D.el("h4", { class: "panel__title", text: "مولّد الأنماط" }));
    patternHost.appendChild(D.el("div", { class: "pattern-row" }, [
      C.select({ label: "النوع", value: st.pattern, options: A.patterns.TYPES.map(function (t) { return { value: t.id, label: t.ar }; }),
        onChange: function (v) { st.pattern = v; drawPattern(); } }),
      C.slider({ label: "المقياس", min: 6, max: 120, value: st.pscale, onInput: function (v) { st.pscale = v; drawPattern(); } }),
      C.slider({ label: "السُمك", min: 1, max: 12, value: st.pthick, onInput: function (v) { st.pthick = v; drawPattern(); } }),
      C.slider({ label: "الدوران", min: 0, max: 90, value: st.pangle, onInput: function (v) { st.pangle = v; drawPattern(); } }),
      C.color({ label: "لون النمط", value: st.pcolor, onInput: function (v) { st.pcolor = v; drawPattern(); } })
    ]));
    var patPreview = D.el("div", { class: "preview preview--pattern" });
    patternHost.appendChild(patPreview);

    wrap.appendChild(D.el("div", { class: "cols" }, [left, right]));
    wrap.appendChild(patternHost);
    root.appendChild(wrap);

    function syncControls() {
      D.clear(paramsHost);
      if (st.shape === "polygon") {
        paramsHost.appendChild(C.slider({ label: "عدد الأضلاع", min: 3, max: 14, value: st.sides, onInput: function (v) { st.sides = v; draw(); } }));
        paramsHost.appendChild(C.slider({ label: "الدوران", min: -180, max: 180, value: st.rot, onInput: function (v) { st.rot = v; draw(); } }));
      }
      if (st.shape === "star" || st.shape === "burst") {
        paramsHost.appendChild(C.slider({ label: "عدد الرؤوس", min: 3, max: 24, value: st.sides, onInput: function (v) { st.sides = v; draw(); } }));
        paramsHost.appendChild(C.slider({ label: "العمق", min: 10, max: 90, value: st.inner * 100, onInput: function (v) { st.inner = v / 100; draw(); } }));
        paramsHost.appendChild(C.slider({ label: "الدوران", min: -180, max: 180, value: st.rot, onInput: function (v) { st.rot = v; draw(); } }));
      }
      if (st.shape === "blob") {
        paramsHost.appendChild(C.slider({ label: "التعقيد", min: 2, max: 8, value: st.complexity, onInput: function (v) { st.complexity = v; draw(); } }));
        paramsHost.appendChild(C.slider({ label: "البذرة", min: 1, max: 99, value: st.seed, onInput: function (v) { st.seed = v; draw(); } }));
      }
      if (st.shape === "rounded") {
        paramsHost.appendChild(C.slider({ label: "نصف القطر", min: 0, max: 200, value: 48, onInput: function (v) { st.radius = v; draw(); } }));
      }
      if (st.shape === "grid" || st.shape === "dots") {
        paramsHost.appendChild(C.slider({ label: "التباعد", min: 8, max: 90, value: st.pscale, onInput: function (v) { st.pscale = v; draw(); } }));
      }
      paramsHost.appendChild(C.slider({ label: "الحجم", min: 120, max: 900, value: st.size, onInput: function (v) { st.size = v; draw(); } }));
      paramsHost.appendChild(C.color({ label: "اللون", value: st.fill, onInput: function (v) { st.fill = v; draw(); } }));
      D.qsa("[data-icon]", paramsHost).forEach(function (n) { n.setAttribute("data-painted", "0"); });
      A.icons.paint(paramsHost);
    }

    function pathFor(size) {
      var c = size / 2, r = size * 0.42;
      switch (st.shape) {
        case "polygon": return A.svg.polygon(c, c, r, st.sides, st.rot);
        case "star": return A.svg.star(c, c, r, st.sides, st.inner, st.rot);
        case "burst": return A.svg.burst(c, c, r, st.sides, st.inner, st.seed);
        case "blob": return A.svg.blob(c, c, r, st.complexity, st.seed, 0.3);
        case "rounded": return A.svg.roundedRect(size * 0.1, size * 0.1, size * 0.8, size * 0.8, st.radius || 48);
        case "grid": return A.svg.gridLines(size, size, st.pscale || 40, 0, 0);
        default: return A.svg.dots(size, size, st.pscale || 30, 3);
      }
    }

    function render() {
      var size = 480;
      var b = A.raster.buffer(size, size);
      var rgb = A.color.hexToRgb(st.fill);
      if (st.shape === "grid" || st.shape === "dots") {
        var pts = A.svg.parsePath(pathFor(size));
        for (var i = 0; i < pts.length; i++) A.raster.fillRect(b, pts[i][0], pts[i][1], 2, 2, rgb.r, rgb.g, rgb.b, 1);
      } else {
        A.raster.fillPolygon(b, A.svg.parsePath(pathFor(size)), rgb.r, rgb.g, rgb.b, 1);
      }
      return b;
    }

    function draw() {
      D.clear(preview);
      preview.appendChild(UI.canvasView(render()));
    }

    function drawPattern() {
      var b = A.patterns.generate({ type: st.pattern, size: 320, scale: st.pscale, thickness: st.pthick,
        angle: st.pangle, fg: st.pcolor, bg: st.pbg, bgAlpha: 1, seed: 5 });
      D.clear(patPreview);
      patPreview.appendChild(UI.canvasView(b));
    }

    function apply() {
      var buf = render();
      if (!ctx.ps.hasDocument()) ctx.ps.createDocument({ width: 1200, height: 900 });
      ctx.ps.createPixelLayer(buf, { name: "شكل: " + st.shape });
      ctx.recent({ title: "شكل " + st.shape, kind: "الأشكال" });
      UI.toast("تم إدراج الشكل كطبقة", "ok");
    }

    async function exportSvg() {
      var body = A.svg.pathElement(pathFor(480), st.fill);
      var text = A.svg.doc(480, 480, body);
      var r = await A.files.saveText("artisan-shape-" + st.shape + ".svg", text, "image/svg+xml");
      UI.toast(r.ok ? "تم تصدير SVG" : "تعذّر التصدير", r.ok ? "ok" : "error");
    }

    async function exportPng() {
      var buf = render();
      var r = await A.files.saveBinary("artisan-shape-" + st.shape + ".png", A.png.encode(buf.data, buf.w, buf.h), "image/png");
      UI.toast(r.ok ? "تم تصدير PNG" : "تعذّر التصدير", r.ok ? "ok" : "error");
    }

    ctx.inspector(D.el("div", { class: "insp" }, [
      D.el("h4", { class: "insp__title", text: "الشكل الحالي" }),
      D.el("div", { class: "insp__row" }, [D.el("span", { text: "النوع" }), D.el("strong", { text: st.shape })]),
      D.el("div", { class: "insp__row" }, [D.el("span", { text: "الحجم" }), D.el("strong", { text: st.size + "px" })]),
      D.el("p", { class: "insp__text", text: "المسار يُبنى رياضيًا، لذلك يصدَّر SVG بحدود نظيفة بلا ضياع تفاصيل." })
    ]));

    syncControls(); draw(); drawPattern();
    A.icons.paint(wrap);
  }

  A.modules.register({ id: "shapes", ar: "الأشكال والأنماط", icon: "shapes", group: "create", mount: mount });
})();
