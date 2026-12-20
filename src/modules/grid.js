/* ARTISAN — Grid Studio: build a grid system, preview it, export guides. */
(function () {
  "use strict";
  var A = window.ARTISAN, D = A.dom, C = A.controls, UI = A.ui;

  function mount(root, ctx) {
    var G = A.grid;
    var st = { type: "columns", width: 1080, height: 1350, columns: 12, gutter: 24, margin: 64,
      baseline: 24, rows: 8, unit: 8, radius: 0, color: "#4CC3B5", grid: null };
    var preview = D.el("div", { class: "grid__preview" });
    var specHost = D.el("div", { class: "grid__spec" });
    var wrap = D.el("div", { class: "page page--grid" });

    wrap.appendChild(D.el("header", { class: "page__head" }, [
      D.el("div", {}, [D.el("h1", { class: "page__title", text: "استوديو الشبكات" }),
        D.el("p", { class: "page__sub", text: "أربعة عشر نظام شبكة، معاينة حقيقية وأدلة قابلة للتصدير" })]),
      D.el("div", { class: "page__actions" }, [
        C.button({ label: "تصدير الأدلة", icon: "download", onClick: exportGuides }),
        C.button({ label: "نسخ JSON", icon: "copy", onClick: copyJson }),
        C.button({ label: "إرسال للوحة", icon: "layers", onClick: sendToBoard })
      ])
    ]));

    wrap.appendChild(D.el("section", { class: "panel" }, [
      D.el("div", { class: "panel__row" }, [
        C.select({ label: "نظام الشبكة", value: st.type,
          options: G.TYPES.map(function (t) { return { value: t.id, label: t.ar }; }),
          onChange: function (v) { st.type = v; build(); } }),
        C.number({ label: "العرض", value: st.width, min: 200, max: 4000, step: 10, onChange: function (v) { st.width = v; build(); } }),
        C.number({ label: "الارتفاع", value: st.height, min: 200, max: 4000, step: 10, onChange: function (v) { st.height = v; build(); } }),
        C.number({ label: "الأعمدة", value: st.columns, min: 1, max: 24, onChange: function (v) { st.columns = v; build(); } }),
        C.number({ label: "الفراغ", value: st.gutter, min: 0, max: 200, onChange: function (v) { st.gutter = v; build(); } }),
        C.number({ label: "الهامش", value: st.margin, min: 0, max: 400, onChange: function (v) { st.margin = v; build(); } })
      ]),
      D.el("div", { class: "panel__row" }, [
        C.number({ label: "خط الأساس", value: st.baseline, min: 4, max: 120, onChange: function (v) { st.baseline = v; build(); } }),
        C.number({ label: "الصفوف", value: st.rows, min: 1, max: 40, onChange: function (v) { st.rows = v; build(); } }),
        C.number({ label: "الوحدة", value: st.unit, min: 1, max: 64, onChange: function (v) { st.unit = v; build(); } }),
        C.number({ label: "استدارة", value: st.radius, min: 0, max: 200, onChange: function (v) { st.radius = v; build(); } }),
        D.el("div", { class: "field" }, [D.el("label", { class: "field__label", text: "لون الشبكة" }),
          (function () { var ci = D.el("input", { type: "color", class: "input--color", value: st.color });
            ci.addEventListener("input", function () { st.color = ci.value; build(); }); return ci; })()])
      ])
    ]));

    wrap.appendChild(D.el("div", { class: "grid__stage" }, [preview]));
    wrap.appendChild(specHost);
    root.appendChild(wrap);

    function build() {
      st.grid = G.build(st);
      var b = st.grid;
      D.clear(preview);
      preview.style.width = Math.min(420, b.width) + "px";
      preview.style.aspectRatio = b.width + " / " + b.height;
      preview.style.setProperty("--grid-color", st.color);
      (b.lines || []).forEach(function (ln) {
        var el = D.el("div", { class: "grid__line grid__line--" + ln.axis });
        if (ln.axis === "x") { el.style.left = (ln.at / b.width * 100) + "%"; el.style.width = (ln.weight || 1) + "px"; }
        else { el.style.top = (ln.at / b.height * 100) + "%"; el.style.height = (ln.weight || 1) + "px"; }
        el.style.opacity = ln.kind === "margin" ? "0.9" : ln.kind === "baseline" ? "0.35" : "0.7";
        preview.appendChild(el);
      });
      (b.areas || []).forEach(function (a) {
        preview.appendChild(D.el("div", { class: "grid__area", style:
          "left:" + (a.x / b.width * 100) + "%;top:" + (a.y / b.height * 100) + "%;width:" + (a.w / b.width * 100) + "%;height:" + (a.h / b.height * 100) + "%;border-radius:" + st.radius + "px" }));
      });
      renderSpec();
    }

    function renderSpec() {
      D.clear(specHost);
      var g = st.grid;
      var rows = [
        ["النظام", (G.TYPES.filter(function (t) { return t.id === st.type; })[0] || {}).ar || st.type],
        ["المقاس", st.width + " × " + st.height],
        ["الأعمدة", String(g.columns || st.columns)],
        ["عرض العمود", (g.columnWidth || 0) + " px"],
        ["الفراغ بين الأعمدة", st.gutter + " px"],
        ["الهامش", st.margin + " px"],
        ["خط الأساس", st.baseline + " px"],
        ["عدد الأسطر", String(g.guides || 0)],
        ["نسبة الكتلة النصية", (g.measure || 0) + " حرفًا تقريبًا"]
      ];
      var tbl = D.el("table", { class: "table" });
      rows.forEach(function (r) {
        tbl.appendChild(D.el("tr", {}, [D.el("th", { text: r[0] }), D.el("td", { text: r[1] })]));
      });
      specHost.appendChild(D.el("h3", { class: "section__title", text: "مواصفات الشبكة" }));
      specHost.appendChild(tbl);
      var list = D.el("ul", { class: "list" });
      (g.notes || []).forEach(function (n) { list.appendChild(D.el("li", { text: n })); });
      specHost.appendChild(list);
    }

    async function exportGuides() {
      var payload = { format: "artisan-grid", version: 1, config: st, grid: st.grid, at: new Date().toISOString() };
      var r = await A.files.saveJson("artisan-grid-" + st.type + ".json", payload);
      UI.toast(r.ok ? "تم تصدير الأدلة" : "تعذّر التصدير", r.ok ? "ok" : "error");
    }

    async function copyJson() {
      try {
        await navigator.clipboard.writeText(JSON.stringify(G.toJson(st), null, 2));
        UI.toast("نُسخ مواصفات الشبكة", "ok");
      } catch (e) { UI.toast("تعذّر النسخ", "warn"); }
    }

    function sendToBoard() {
      if (!A.board || !A.board.applyGrid) { UI.toast("اللوحة غير متاحة", "warn"); return; }
      A.board.applyGrid(st.grid, st.color);
      UI.toast("أُرسلت الشبكة إلى اللوحة", "ok");
    }

    build();
    ctx.inspector(D.el("div", { class: "insp" }, [
      D.el("h4", { class: "insp__title", text: "الشبكة" }),
      D.el("div", { class: "insp__row" }, [D.el("span", { text: "الأنظمة المتاحة" }), D.el("strong", { text: String(G.TYPES.length) })]),
      D.el("div", { class: "insp__row" }, [D.el("span", { text: "الأدلة الحالية" }), D.el("strong", { text: String((st.grid && st.grid.guides) || 0) })]),
      D.el("p", { class: "insp__text", text: "المعاينة مرسومة بمواصفات الشبكة نفسها التي تُصدَّر، فلا فرق بين ما تراه وما تحصل عليه." })
    ]));
  }

  A.modules.register({ id: "grid", ar: "استوديو الشبكات", icon: "grid", group: "create", mount: mount });
})();
