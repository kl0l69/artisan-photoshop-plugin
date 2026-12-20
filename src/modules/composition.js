/* ARTISAN — composition and layout assistant. */
(function () {
  "use strict";
  var A = window.ARTISAN, D = A.dom, C = A.controls, UI = A.ui;

  var GUIDES = [
    { value: "thirds", label: "أثلاث" }, { value: "golden", label: "نسبة ذهبية" },
    { value: "center", label: "مركز" }, { value: "diagonal", label: "أقطار" },
    { value: "safe", label: "منطقة آمنة" }, { value: "grid", label: "شبكة 12" }
  ];

  function mount(root, ctx) {
    var st = { guide: "thirds", margin: 5, showBalance: true };
    var preview = D.el("div", { class: "preview" });
    var report = D.el("div", { class: "report" });
    var wrap = D.el("div", { class: "page page--comp" });

    wrap.appendChild(D.el("header", { class: "page__head" }, [
      D.el("div", {}, [D.el("h1", { class: "page__title", text: "التكوين والتخطيط" }),
        D.el("p", { class: "page__sub", text: "أدلة تكوين، مناطق آمنة، وتحليل توازن بصري بالأرقام" })]),
      D.el("div", { class: "page__actions" }, [
        C.button({ label: "إضافة الأدلة كطبقة", icon: "plus", variant: "primary", onClick: apply })
      ])
    ]));

    var controls = D.el("div", { class: "panel" }, [
      D.el("h4", { class: "panel__title", text: "الأدلة" }),
      C.select({ label: "النوع", value: st.guide, options: GUIDES, onChange: function (v) { st.guide = v; draw(); } }),
      C.slider({ label: "الهامش الآمن (مم)", min: 0, max: 20, value: st.margin, onInput: function (v) { st.margin = v; draw(); } }),
      C.toggle({ label: "تحليل التوازن", checked: true, onChange: function (v) { st.showBalance = v; draw(); } })
    ]);

    wrap.appendChild(D.el("div", { class: "cols" }, [controls, D.el("div", { class: "panel" }, [
      D.el("h4", { class: "panel__title", text: "معاينة" }), preview, report
    ])]));
    root.appendChild(wrap);

    function base() {
      var b = A.raster.buffer(520, 360);
      A.raster.linearGradient(b, 0, 0, 0, b.h, [[0, 32, 38, 52, 1], [1, 16, 18, 24, 1]]);
      A.raster.fillCircle(b, 330, 150, 78, 240, 200, 120, 0.9);
      A.raster.fillRect(b, 60, 230, 200, 90, 70, 110, 170, 0.85);
      return b;
    }

    function drawGuides(g, w, h) {
      var lines = [];
      if (st.guide === "thirds") {
        lines.push([w / 3, 0, w / 3, h], [2 * w / 3, 0, 2 * w / 3, h], [0, h / 3, w, h / 3], [0, 2 * h / 3, w, 2 * h / 3]);
      } else if (st.guide === "golden") {
        var phi = 0.618;
        lines.push([w * phi, 0, w * phi, h], [0, h * phi, w, h * phi], [w * (1 - phi), 0, w * (1 - phi), h], [0, h * (1 - phi), w, h * (1 - phi)]);
        lines.push([0, 0, w * phi, h * phi], [w, 0, w * (1 - phi), h * phi]);
      } else if (st.guide === "center") {
        lines.push([w / 2, 0, w / 2, h], [0, h / 2, w, h / 2]);
      } else if (st.guide === "diagonal") {
        lines.push([0, 0, w, h], [w, 0, 0, h]);
      } else if (st.guide === "grid") {
        for (var i = 1; i < 12; i++) lines.push([(w / 12) * i, 0, (w / 12) * i, h]);
        for (var j = 1; j < 12; j++) lines.push([0, (h / 12) * j, w, (h / 12) * j]);
      }
      return lines;
    }

    function draw() {
      var b = base();
      var sheet = A.raster.cloneBuffer(b);
      drawGuides(st.guide, b.w, b.h).forEach(function (l) {
        A.raster.strokeLine(sheet, l[0], l[1], l[2], l[3], 1, 120, 200, 255, 0.75);
      });
      if (st.guide === "safe" || st.margin > 0) {
        var m = Math.max(4, Math.round((st.margin / 25.4) * 72 * (b.w / 520)));
        A.raster.strokeLine(sheet, m, m, b.w - m, m, 2, 255, 180, 90, 0.9);
        A.raster.strokeLine(sheet, b.w - m, m, b.w - m, b.h - m, 2, 255, 180, 90, 0.9);
        A.raster.strokeLine(sheet, b.w - m, b.h - m, m, b.h - m, 2, 255, 180, 90, 0.9);
        A.raster.strokeLine(sheet, m, b.h - m, m, m, 2, 255, 180, 90, 0.9);
      }
      D.clear(preview);
      preview.appendChild(UI.canvasView(sheet));
      if (st.showBalance) analyzeBalance(b);
    }

    function analyzeBalance(b) {
      D.clear(report);
      var lx = 0, ly = 0, total = 0;
      for (var y = 0; y < b.h; y += 2) for (var x = 0; x < b.w; x += 2) {
        var i = A.raster.idx(b, x, y);
        var l = (0.2126 * b.data[i] + 0.7152 * b.data[i + 1] + 0.0722 * b.data[i + 2]) / 255;
        var wgt = l * l;
        lx += x * wgt; ly += y * wgt; total += wgt;
      }
      lx = lx / total; ly = ly / total;
      var dx = (lx - b.w / 2) / (b.w / 2), dy = (ly - b.h / 2) / (b.h / 2);
      var side = dx > 0.08 ? "يمين" : dx < -0.08 ? "يسار" : "متوازن أفقيًا";
      report.appendChild(UI.kpi("مركز الثقل", Math.round(lx) + "," + Math.round(ly)));
      report.appendChild(UI.kpi("الانحياز الأفقي", String(Math.round(dx * 100) / 100)));
      report.appendChild(UI.kpi("الانحياز الرأسي", String(Math.round(dy * 100) / 100)));
      report.appendChild(D.el("p", { class: "insp__text", text: "الثقل البصري: " + side + (Math.abs(dx) > 0.25 ? " — انحياز قوي يحتاج موازنة بعنصر مقابل" : "") }));
    }

    function apply() {
      if (!ctx.ps.hasDocument()) ctx.ps.createDocument({ width: 1600, height: 1200 });
      var doc = ctx.ps.getDocument();
      var layer = A.raster.buffer(doc.width, doc.height);
      drawGuides(st.guide, doc.width, doc.height).forEach(function (l) {
        A.raster.strokeLine(layer, l[0], l[1], l[2], l[3], 2, 120, 200, 255, 0.85);
      });
      ctx.ps.createPixelLayer(layer, { name: "أدلة: " + st.guide, opacity: 60 });
      ctx.recent({ title: "أدلة " + st.guide, kind: "التكوين" });
      UI.toast("تمت إضافة الأدلة كطبقة", "ok");
    }

    ctx.inspector(D.el("div", { class: "insp" }, [
      D.el("h4", { class: "insp__title", text: "الدليل" }),
      D.el("div", { class: "insp__row" }, [D.el("span", { text: "النوع" }), D.el("strong", { text: st.guide })]),
      D.el("p", { class: "insp__text", text: "الأدلة تُرسم كطبقة شفافة مستقلة، فتُخفى أو تُحذف دون أثر على التصميم." })
    ]));

    draw();
    A.icons.paint(wrap);
  }

  A.modules.register({ id: "composition", ar: "التكوين", icon: "grid", group: "create", mount: mount });
})();
