/* ARTISAN — typography and Arabic type studio. */
(function () {
  "use strict";
  var A = window.ARTISAN, D = A.dom, C = A.controls, UI = A.ui;

  function mount(root, ctx) {
    /* start from a font that is actually installed here, not from a guess */
    var installedFonts = A.typography.ARABIC_FONTS.filter(function (f) {
      return ctx.fontInstalled && ctx.fontInstalled(f.family);
    });
    var st = {
      text: "التصميم الجيد ليس ما يبدو جميلًا فقط، بل ما يعمل بوضوح وسهولة",
      font: installedFonts.length ? installedFonts[0].family : "Cairo", size: 40, lineHeight: 1.75, tracking: 0, align: "right",
      justify: false, effect: "none", color: "#f2f5fa", maxWidth: 640
    };
    var wrap = D.el("div", { class: "page page--type" });

    wrap.appendChild(D.el("header", { class: "page__head" }, [
      D.el("div", {}, [D.el("h1", { class: "page__title", text: "الخطوط والعربية" }),
        D.el("p", { class: "page__sub", text: "تشكيل عربي أصلي، كشيدة ذكية، أزواج خطوط وتأثيرات" })]),
      D.el("div", { class: "page__actions" }, [
        C.button({ label: "تحليل النص", icon: "eye", onClick: analyze }),
        C.button({ label: "اكتب في المستند", icon: "plus", variant: "primary", onClick: write })
      ])
    ]));

    var previewHost = D.el("div", { class: "type-preview" });
    var controls = D.el("div", { class: "panel" });
    var stats = D.el("div", { class: "type-stats" });
    var fontsHost = D.el("div", { class: "panel" });

    controls.appendChild(D.el("h4", { class: "panel__title", text: "النص" }));
    controls.appendChild(C.text({ label: "", value: st.text, multiline: true, rows: 3, dir: "rtl",
      onInput: function (v) { st.text = v; draw(); } }));
    controls.appendChild(C.select({ label: "الخط", value: st.font,
      options: A.typography.ARABIC_FONTS.map(function (f) { return { value: f.family, label: f.family + " — " + f.ar }; }),
      onChange: function (v) { st.font = v; draw(); } }));
    controls.appendChild(C.slider({ label: "الحجم", min: 12, max: 120, value: st.size, onInput: function (v) { st.size = v; draw(); } }));
    controls.appendChild(C.slider({ label: "تباعد الأسطر", min: 1, max: 2.6, step: 0.05, decimals: 2, value: st.lineHeight, onInput: function (v) { st.lineHeight = v; draw(); } }));
    controls.appendChild(C.slider({ label: "التتبّع", min: -50, max: 200, value: st.tracking, onInput: function (v) { st.tracking = v; draw(); } }));
    controls.appendChild(C.segmented({ label: "المحاذاة", value: "right", options: [
      { label: "يمين", value: "right" }, { label: "وسط", value: "center" }, { label: "يسار", value: "left" }],
      onChange: function (v) { st.align = v; draw(); } }));
    controls.appendChild(C.toggle({ label: "تسوية بالكشيدة", checked: false, onChange: function (v) { st.justify = v; draw(); } }));
    controls.appendChild(C.select({ label: "تأثير", value: "none", options: A.typography.EFFECTS.map(function (e) { return { value: e.id, label: e.ar }; }),
      onChange: function (v) { st.effect = v; draw(); } }));
    controls.appendChild(C.color({ label: "اللون", value: st.color, onInput: function (v) { st.color = v; draw(); } }));

    fontsHost.appendChild(D.el("h4", { class: "panel__title", text: "الخطوط المتاحة" }));
    var fontList = D.el("div", { class: "fontlist" });
    A.typography.availableFonts(function (family) { return ctx.fontInstalled ? ctx.fontInstalled(family) : null; }).forEach(function (f) {
      var row = D.el("button", { class: "fontlist__item" + (f.family === st.font ? " is-active" : ""), type: "button" }, [
        D.el("span", { class: "fontlist__name", text: f.family }),
        D.el("span", { class: "fontlist__sample", style: { fontFamily: "'" + f.family + "', serif" }, text: "أبجد هوّز" }),
        UI.badge(f.installed === false ? "غير مثبّت" : (f.installed ? "مثبّت" : "غير معروف"), f.installed === false ? "warn" : "neutral")
      ]);
      row.addEventListener("click", function () {
        st.font = f.family;
        D.qsa(".fontlist__item", fontList).forEach(function (x) { x.classList.remove("is-active"); });
        row.classList.add("is-active");
        draw();
      });
      fontList.appendChild(row);
    });
    fontsHost.appendChild(fontList);
    fontsHost.appendChild(D.el("h4", { class: "panel__title", text: "أزواج مقترحة" }));
    A.typography.PAIRS.forEach(function (p) {
      var b = D.el("button", { class: "pair", type: "button" }, [
        D.el("strong", { text: p.ar + " + " + p.latin }),
        D.el("span", { text: p.note })
      ]);
      b.addEventListener("click", function () { st.font = p.ar; draw(); UI.toast("تم تطبيق الزوج: " + p.ar + " + " + p.latin, "ok"); });
      fontsHost.appendChild(b);
    });

    wrap.appendChild(D.el("div", { class: "cols" }, [controls, D.el("div", {}, [previewHost, stats])]));
    wrap.appendChild(D.el("div", { class: "cols" }, [fontsHost]));
    root.appendChild(wrap);

    function measure(text) {
      var c = document.createElement("canvas").getContext("2d");
      c.font = st.size + "px '" + st.font + "', serif";
      return c.measureText(text).width;
    }

    function draw() {
      var probeLayout = A.typography.layout(st.text, {
        fontSize: st.size, lineHeight: st.lineHeight, justify: st.justify,
        maxWidth: st.maxWidth, align: st.align, tracking: st.tracking
      }, measure);
      var c = document.createElement("canvas");
      c.width = 900;
      c.height = Math.max(220, Math.min(620, probeLayout.lines.length * probeLayout.lineHeightPx + 120));
      var g = c.getContext("2d");
      g.fillStyle = "#14161c"; g.fillRect(0, 0, c.width, c.height);
      g.fillStyle = "#0f1116"; g.fillRect(20, 20, c.width - 40, c.height - 40);
      var layout = A.typography.layout(st.text, {
        fontSize: st.size, lineHeight: st.lineHeight, justify: st.justify,
        maxWidth: st.maxWidth, align: st.align, tracking: st.tracking
      }, measure);
      g.font = st.size + "px '" + st.font + "', serif";
      g.direction = "rtl";
      g.textAlign = st.align === "center" ? "center" : (st.align === "left" ? "left" : "right");
      var x = st.align === "center" ? c.width / 2 : (st.align === "left" ? 56 : c.width - 56);
      var y = 90;
      g.fillStyle = st.color;
      if (st.effect === "shadow" || st.effect === "neon" || st.effect === "emboss") {
        g.shadowColor = "rgba(90,200,255,.8)";
        g.shadowBlur = st.effect === "neon" ? 18 : 6;
      }
      layout.lines.forEach(function (line) {
        g.fillText(line.text, x, y);
        y += layout.lineHeightPx;
      });
      g.shadowBlur = 0;
      D.clear(previewHost);
      previewHost.appendChild(c);
      D.clear(stats);
      var info = A.arabic.analyze(st.text);
      stats.appendChild(UI.kpi("حروف", info.chars));
      stats.appendChild(UI.kpi("كلمات", info.words));
      stats.appendChild(UI.kpi("مواضع كشيدة", info.kashidaSlots));
      stats.appendChild(UI.kpi("كشيدات مضافة", layout.lines.reduce(function (n, l) { return n + (l.kashidas || 0); }, 0)));
      stats.appendChild(UI.kpi("العرض", Math.round(layout.width) + "px"));
      var issues = A.typography.validate(Object.assign({}, st, { text: st.text }));
      if (issues.length) {
        stats.appendChild(D.el("div", { class: "type-warn" }, issues.map(function (i) { return D.el("span", { class: "warn", text: i.ar }); })));
      }
    }

    function analyze() {
      var info = A.arabic.analyze(st.text);
      UI.modal({ title: "تحليل النص العربي", body: D.el("div", { class: "modal__grid" }, [
        D.el("div", { class: "insp__row" }, [D.el("span", { text: "الحروف" }), D.el("strong", { text: info.chars })]),
        D.el("div", { class: "insp__row" }, [D.el("span", { text: "العربية" }), D.el("strong", { text: info.arabic })]),
        D.el("div", { class: "insp__row" }, [D.el("span", { text: "اللاتينية" }), D.el("strong", { text: info.latin })]),
        D.el("div", { class: "insp__row" }, [D.el("span", { text: "الأرقام" }), D.el("strong", { text: info.digits })]),
        D.el("div", { class: "insp__row" }, [D.el("span", { text: "مواضع الكشيدة" }), D.el("strong", { text: info.kashidaSlots })]),
        D.el("div", { class: "insp__row" }, [D.el("span", { text: "نص مختلط" }), D.el("strong", { text: info.mixed ? "نعم" : "لا" })]),
        D.el("p", { class: "insp__text", text: "النص مُرتَّب بصريًا: " + A.arabic.visual(st.text, "rtl") })
      ]), actions: [{ label: "إغلاق", value: true }] });
    }

    function write() {
      if (!ctx.ps.hasDocument()) ctx.ps.createDocument({ width: 1600, height: 1200 });
      ctx.ps.createTextLayer({ text: st.text, font: A.typography.postscriptName(st.font), size: st.size,
        color: st.color, direction: "rtl", align: st.align })
        .then(function (res) {
          ctx.recent({ title: "نص عربي: " + st.text.slice(0, 20), kind: "الخطوط" });
          UI.toast(res && res.id ? "تم إنشاء طبقة نص بالخط " + st.font : "تعذّر إنشاء الطبقة",
            res && res.id ? "ok" : "warn", 3000);
        });
    }

    ctx.inspector(D.el("div", { class: "insp" }, [
      D.el("h4", { class: "insp__title", text: "الخط" }),
      D.el("div", { class: "insp__row" }, [D.el("span", { text: "العائلة" }), D.el("strong", { text: st.font })]),
      D.el("div", { class: "insp__row" }, [D.el("span", { text: "الحجم" }), D.el("strong", { text: st.size + "pt" })]),
      D.el("p", { class: "insp__text", text: "الكشيدة U+0640 تُدرج داخل الكلمة، فيتعامل معها محرّك التشكيل في فوتوشوب كامتداد طبيعي للحرف." })
    ]));

    draw();
    A.icons.paint(wrap);
  }

  A.modules.register({ id: "typography", ar: "الخطوط والعربية", icon: "type", group: "create", mount: mount });
})();
