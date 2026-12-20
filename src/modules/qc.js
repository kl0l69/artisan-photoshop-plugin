/* ARTISAN — quality control and design inspector module. */
(function () {
  "use strict";
  var A = window.ARTISAN, D = A.dom, C = A.controls, UI = A.ui;

  function mount(root, ctx) {
    var st = { textColor: "#e8ecf4", bgColor: "#141821", large: false, size: 16, margin: 5 };
    var reportHost = D.el("div", { class: "qc" });
    var wrap = D.el("div", { class: "page page--qc" });

    wrap.appendChild(D.el("header", { class: "page__head" }, [
      D.el("div", {}, [D.el("h1", { class: "page__title", text: "فحص الجودة" }),
        D.el("p", { class: "page__sub", text: "قياسات رقمية: دقة، مقاس، تباين، منطقة آمنة، تسمية الطبقات" })]),
      D.el("div", { class: "page__actions" }, [
        C.button({ label: "تصدير التقرير", icon: "download", onClick: exportReport }),
        C.button({ label: "تشغيل الفحص", icon: "check", variant: "primary", onClick: run })
      ])
    ]));

    var controls = D.el("div", { class: "panel" }, [
      D.el("h4", { class: "panel__title", text: "معايير الفحص" }),
      C.color({ label: "لون النص", value: st.textColor, onInput: function (v) { st.textColor = v; } }),
      C.color({ label: "لون الخلفية", value: st.bgColor, onInput: function (v) { st.bgColor = v; } }),
      C.toggle({ label: "نص كبير (≥18pt)", checked: false, onChange: function (v) { st.large = v; } }),
      C.slider({ label: "حجم النص", min: 8, max: 72, value: st.size, onInput: function (v) { st.size = v; } }),
      C.slider({ label: "الهامش الآمن (مم)", min: 0, max: 20, value: st.margin, onInput: function (v) { st.margin = v; } })
    ]);

    wrap.appendChild(D.el("div", { class: "cols" }, [controls, D.el("div", { class: "panel" }, [
      D.el("h4", { class: "panel__title", text: "النتائج" }), reportHost
    ])]));
    root.appendChild(wrap);

    function run() {
      var doc = ctx.ps.getDocument();
      var report = A.qc.run(doc, {
        layers: ctx.ps.listLayers(), textColor: st.textColor, bgColor: st.bgColor,
        largeText: st.large, textSize: st.size, marginMm: st.margin,
        colors: ["#141821", "#3d7bff", "#f2f5fa"]
      });
      st.report = report;
      D.clear(reportHost);
      reportHost.appendChild(D.el("div", { class: "qc__verdict qc__verdict--" + report.verdict }, [
        D.el("strong", { text: report.verdict === "pass" ? "سليم" : report.verdict === "warn" ? "تحذيرات" : "مشاكل" }),
        D.el("span", { text: report.fails + " مشكلة · " + report.warns + " تحذير" })
      ]));
      report.results.forEach(function (r) {
        reportHost.appendChild(D.el("div", { class: "qc__row qc__row--" + r.level }, [
          D.el("span", { class: "qc__dot" }),
          D.el("span", { class: "qc__text", text: r.ar }),
          UI.badge(r.level === "pass" ? "سليم" : r.level === "warn" ? "تحذير" : "مشكلة", r.level)
        ]));
      });
      UI.toast("انتهى الفحص: " + report.verdict, report.verdict === "pass" ? "ok" : "warn");
    }

    async function exportReport() {
      if (!st.report) run();
      var payload = { at: st.report.at, verdict: st.report.verdict, results: st.report.results,
        document: ctx.ps.getDocument() };
      var r = await A.files.saveJson("artisan-qc-report.json", payload);
      UI.toast(r.ok ? "تم تصدير التقرير" : "تعذّر التصدير", r.ok ? "ok" : "error");
    }

    ctx.inspector(D.el("div", { class: "insp" }, [
      D.el("h4", { class: "insp__title", text: "الفحص" }),
      D.el("p", { class: "insp__text", text: "كل نتيجة مبنية على قياس فعلي (ppi، نسبة تباين، عدد الطبقات) وليس على تقدير." })
    ]));

    run();
    A.icons.paint(wrap);
  }

  A.modules.register({ id: "qc", ar: "فحص الجودة", icon: "check", group: "deliver", mount: mount });
})();
