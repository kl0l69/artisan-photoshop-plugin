/* ARTISAN — Grid Studio: build a grid system, preview it, export its guides. */
(function () {
  "use strict";
  var A = window.ARTISAN, D = A.dom, C = A.controls, UI = A.ui;
  var SVGNS = "http://www.w3.org/2000/svg";

  function mount(root, ctx) {
    var G = A.grid;
    var st = { system: "columns", width: 1080, height: 1350, columns: 12, rows: 6, gutter: 24,
      margin: 64, baseline: 32, color: "#4CC3B5", result: null };
    var stage = D.el("div", { class: "grid__stage" });
    var specHost = D.el("div", { class: "grid__spec" });
    var wrap = D.el("div", { class: "page page--grid" });

    wrap.appendChild(D.el("header", { class: "page__head" }, [
      D.el("div", {}, [D.el("h1", { class: "page__title", text: "استوديو الشبكات" }),
        D.el("p", { class: "page__sub", text: G.SYSTEMS.length + " نظام شبكة، معاينة من نفس الأرقام التي تُصدَّر" })]),
      D.el("div", { class: "page__actions" }, [
        C.button({ label: "إدراج الأدلة في المستند", icon: "plus", variant: "primary", onClick: insertGuides }),
        C.button({ label: "تصدير JSON", icon: "download", onClick: exportGrid }),
        C.button({ label: "نسخ الأدلة", icon: "copy", onClick: copyGuides })
      ])
    ]));

    wrap.appendChild(D.el("section", { class: "panel" }, [
      D.el("div", { class: "panel__row" }, [
        C.select({ label: "نظام الشبكة", value: st.system,
          options: G.SYSTEMS.map(function (s) { return { value: s.id, label: s.ar }; }),
          onChange: function (v) { st.system = v; build(); } }),
        C.number({ label: "العرض", value: st.width, min: 200, max: 4000, step: 10, onChange: function (v) { st.width = v; build(); } }),
        C.number({ label: "الارتفاع", value: st.height, min: 200, max: 4000, step: 10, onChange: function (v) { st.height = v; build(); } }),
        C.number({ label: "الأعمدة", value: st.columns, min: 1, max: 24, onChange: function (v) { st.columns = v; build(); } }),
        C.number({ label: "الصفوف", value: st.rows, min: 1, max: 40, onChange: function (v) { st.rows = v; build(); } }),
        C.number({ label: "الفراغ", value: st.gutter, min: 0, max: 200, onChange: function (v) { st.gutter = v; build(); } }),
        C.number({ label: "الهامش", value: st.margin, min: 0, max: 400, onChange: function (v) { st.margin = v; build(); } }),
        C.number({ label: "خط الأساس", value: st.baseline, min: 4, max: 120, onChange: function (v) { st.baseline = v; build(); } }),
        D.el("div", { class: "field" }, [D.el("label", { class: "field__label", text: "لون الشبكة" }),
          (function () { var ci = D.el("input", { type: "color", class: "input--color", value: st.color });
            ci.addEventListener("input", function () { st.color = ci.value; build(); }); return ci; })()])
      ])
    ]));

    wrap.appendChild(stage);
    wrap.appendChild(specHost);
    root.appendChild(wrap);

    function build() {
      st.result = G.build({ system: st.system, width: st.width, height: st.height, columns: st.columns,
        rows: st.rows, gutter: st.gutter, margin: st.margin, baseline: st.baseline, unit: "px" });
      draw();
      renderSpec();
    }

    function draw() {
      D.clear(stage);
      var r = st.result;
      var box = D.el("div", { class: "grid__frame", style: "aspect-ratio:" + st.width + " / " + st.height });
      var svg = document.createElementNS(SVGNS, "svg");
      svg.setAttribute("viewBox", "0 0 " + st.width + " " + st.height);
      svg.setAttribute("class", "grid__svg");
      svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
      var bg = document.createElementNS(SVGNS, "rect");
      bg.setAttribute("width", st.width); bg.setAttribute("height", st.height);
      bg.setAttribute("class", "grid__bg");
      svg.appendChild(bg);
      r.lines.forEach(function (l) {
        var ln = document.createElementNS(SVGNS, "line");
        ln.setAttribute("x1", l[0]); ln.setAttribute("y1", l[1]);
        ln.setAttribute("x2", l[2]); ln.setAttribute("y2", l[3]);
        ln.setAttribute("stroke", st.color);
        ln.setAttribute("stroke-width", Math.max(1, st.width / 900));
        ln.setAttribute("opacity", "0.75");
        svg.appendChild(ln);
      });
      (r.circles || []).forEach(function (c) {
        var ci = document.createElementNS(SVGNS, "circle");
        ci.setAttribute("cx", c.x); ci.setAttribute("cy", c.y); ci.setAttribute("r", c.r);
        ci.setAttribute("fill", "none"); ci.setAttribute("stroke", st.color);
        ci.setAttribute("stroke-width", Math.max(1, st.width / 1200)); ci.setAttribute("opacity", "0.5");
        svg.appendChild(ci);
      });
      box.appendChild(svg);
      stage.appendChild(box);
      stage.appendChild(D.el("p", { class: "insp__text", text: r.lines.length + " خطًا و" + (r.circles || []).length + " دائرة على مساحة " + st.width + " × " + st.height + " بكسل." }));
    }

    function renderSpec() {
      D.clear(specHost);
      var p = st.result.spec;
      var guides = G.guideList(st.result);
      var rows = [
        ["النظام", (G.SYSTEMS.filter(function (s) { return s.id === p.system; })[0] || {}).ar || p.system],
        ["المقاس", p.width + " × " + p.height + " px"],
        ["الأعمدة", String(p.columns)],
        ["الصفوف", String(p.rows)],
        ["الفراغ", p.gutter + " px"],
        ["الهامش", p.margin + " px"],
        ["خط الأساس", p.baseline + " px"],
        ["عدد الأدلة الفريدة", String(guides.length)],
        ["عدد الخطوط", String(st.result.lines.length)]
      ];
      var tbl = D.el("table", { class: "table" });
      rows.forEach(function (r) { tbl.appendChild(D.el("tr", {}, [D.el("th", { text: r[0] }), D.el("td", { text: r[1] })])); });
      specHost.appendChild(D.el("h3", { class: "section__title", text: "مواصفات الشبكة" }));
      specHost.appendChild(tbl);
      var list = D.el("ul", { class: "list" });
      guides.slice(0, 12).forEach(function (g) {
        list.appendChild(D.el("li", { text: (g.orientation === "vertical" ? "دليل رأسي عند " : "دليل أفقي عند ") + g.position + " px" }));
      });
      if (guides.length > 12) list.appendChild(D.el("li", { text: "و" + (guides.length - 12) + " دليلًا آخر…" }));
      specHost.appendChild(list);
    }

    /* the guides the panel draws are the guides it now puts in the document */
    async function insertGuides() {
      var list = G.guideList(st.result);
      if (!list.length) { UI.toast("لا توجد أدلة لإدراجها", "warn"); return; }
      var had = ctx.ps.hasDocument();
      var ok = 0, fail = 0;
      for (var i = 0; i < list.length; i++) {
        var r = await ctx.ps.createGuide({ position: list[i].position, orientation: list[i].orientation });
        if (r && (r.ok || r.id)) ok++; else fail++;
      }
      var doc = ctx.ps.getDocument();
      UI.toast("أُدرج " + ok + " دليلًا" + (fail ? " وفشل " + fail : ""), fail ? "warn" : "ok", 3200);
      if (!had) UI.toast("لم يكن هناك مستند مفتوح، فأنشأت واحدًا", "warn", 4200);
      if (doc && (doc.width < st.width || doc.height < st.height)) {
        UI.toast("مقاس المستند أصغر من الشبكة، والأدلة خارج الحد لن تُدرج", "warn", 5000);
      }
    }

    async function exportGrid() {
      var payload = { spec: st.result.spec, guides: G.guideList(st.result),
        lines: st.result.lines.length, json: G.toJson(st.result), at: new Date().toISOString() };
      var r = await A.files.saveJson("artisan-grid-" + st.system + ".json", payload);
      UI.toast(r.ok ? "تم تصدير الشبكة" : "تعذّر التصدير", r.ok ? "ok" : "error");
    }

    async function copyGuides() {
      var text = G.guideList(st.result).map(function (g) {
        return (g.orientation === "vertical" ? "V " : "H ") + g.position;
      }).join("\n");
      try { await navigator.clipboard.writeText(text); UI.toast("نُسخت " + G.guideList(st.result).length + " دليلًا", "ok"); }
      catch (e) { UI.toast("تعذّر النسخ", "warn"); }
    }

    build();
    ctx.inspector(D.el("div", { class: "insp" }, [
      D.el("h4", { class: "insp__title", text: "الشبكة" }),
      D.el("div", { class: "insp__row" }, [D.el("span", { text: "الأنظمة" }), D.el("strong", { text: String(G.SYSTEMS.length) })]),
      D.el("div", { class: "insp__row" }, [D.el("span", { text: "الخطوط" }), D.el("strong", { text: String(st.result.lines.length) })]),
      D.el("p", { class: "insp__text", text: "المعاينة مرسومة بنفس الأرقام المصدَّرة، فلا فرق بين ما تراه وما تحصل عليه." })
    ]));
  }

  A.modules.register({ id: "grid", ar: "استوديو الشبكات", icon: "grid", group: "create", mount: mount });
})();
