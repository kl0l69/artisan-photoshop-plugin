/* ARTISAN — Color Harmony Lab: generate palettes from the harmony engine. */
(function () {
  "use strict";
  var A = window.ARTISAN, D = A.dom, C = A.controls, UI = A.ui;

  function mount(root, ctx) {
    var H = A.harmony;
    var st = { base: "#2F6F6B", mode: "analogous", mood: "calm", count: 5, dark: false, locks: {}, result: null };
    var swatchHost = D.el("div", { class: "pal__swatches" });
    var rampHost = D.el("div", { class: "pal__ramps" });
    var wrap = D.el("div", { class: "page page--harmony" });

    wrap.appendChild(D.el("header", { class: "page__head" }, [
      D.el("div", {}, [D.el("h1", { class: "page__title", text: "مختبر التناغم اللوني" }),
        D.el("p", { class: "page__sub", text: H.MODES.length + " أنماط تناغم، " + H.MOODS.length + " أمزجة، أدوار قابلة للقفل وتباين محسوب" })]),
      D.el("div", { class: "page__actions" }, [
        C.button({ label: "توليد", icon: "refresh", variant: "primary", onClick: generate }),
        C.button({ label: "تصدير", icon: "download", onClick: exportPalette }),
        C.button({ label: "نسخ CSS", icon: "copy", onClick: copyCss })
      ])
    ]));

    var baseField = C.text({ label: "اللون الأساسي", value: st.base, onInput: function (v) {
      if (/^#[0-9a-f]{6}$/i.test(v.trim())) { st.base = v.trim(); generate(); }
    } });
    var picker = D.el("input", { type: "color", class: "input--color", value: st.base, "aria-label": "منتقي اللون" });
    picker.addEventListener("input", function () { st.base = picker.value; baseField.setValue(st.base); generate(); });

    wrap.appendChild(D.el("section", { class: "panel" }, [
      D.el("div", { class: "panel__row" }, [
        D.el("div", { class: "field" }, [D.el("label", { class: "field__label", text: "اللون الأساسي" }), picker]),
        baseField,
        C.select({ label: "نمط التناغم", value: st.mode,
          options: H.MODES.map(function (m) { return { value: m.id, label: m.ar }; }),
          onChange: function (v) { st.mode = v; generate(); } }),
        C.select({ label: "المزاج", value: st.mood,
          options: H.MOODS.map(function (m) { return { value: m.id, label: m.ar }; }),
          onChange: function (v) { st.mood = v; generate(); } }),
        C.select({ label: "عدد الأدوار", value: String(st.count),
          options: [3, 4, 5, 6].map(function (n) { return { value: String(n), label: String(n) }; }),
          onChange: function (v) { st.count = Number(v); st.locks = {}; generate(); } }),
        C.toggle({ label: "خلفية داكنة", value: st.dark, onChange: function (v) { st.dark = v; generate(); } })
      ]),
      D.el("p", { class: "panel__hint", text: "اقفل أي لون لتثبيته أثناء التوليد. النقر على اللون ينسخ كوده. نسب التباين محسوبة رياضيًا لا مقدّرة." })
    ]));

    wrap.appendChild(swatchHost);
    wrap.appendChild(D.el("h3", { class: "section__title", text: "تدرجات مشتقة من اللون الأساسي" }));
    wrap.appendChild(rampHost);
    root.appendChild(wrap);

    function generate() {
      st.result = H.palette({ base: st.base, mode: st.mode, mood: st.mood, count: st.count, locks: st.locks, dark: st.dark });
      render();
    }

    async function copyText(text, msg) {
      try { await navigator.clipboard.writeText(text); UI.toast(msg, "ok", 1600); }
      catch (e) { UI.toast("انسخ يدويًا: " + text, "warn", 4000); }
    }

    function render() {
      D.clear(swatchHost);
      var r = st.result;
      if (!r) return;
      var row = D.el("div", { class: "swatches" });
      r.colors.forEach(function (c) {
        var sw = D.el("div", { class: "swatch" + (c.locked ? " is-locked" : ""), style: "background:" + c.hex });
        sw.appendChild(D.el("div", { class: "swatch__body" }, [
          D.el("span", { class: "swatch__role", text: c.roleAr }),
          D.el("code", { class: "swatch__hex", text: c.hex.toUpperCase() })
        ]));
        sw.appendChild(D.el("div", { class: "swatch__acts" }, [
          C.button({ label: "", icon: "copy", variant: "ghost", onClick: function (e) {
            e.stopPropagation(); copyText(c.hex.toUpperCase(), "نُسخ " + c.hex.toUpperCase()); } }),
          C.button({ label: "", icon: c.locked ? "lock" : "unlock", variant: "ghost", onClick: function (e) {
            e.stopPropagation();
            if (st.locks[c.role]) delete st.locks[c.role]; else st.locks[c.role] = c.hex;
            generate();
          } })
        ]));
        sw.addEventListener("click", function () { copyText(c.hex.toUpperCase(), "نُسخ " + c.hex.toUpperCase()); });
        row.appendChild(sw);
      });
      swatchHost.appendChild(row);

      var pairs = D.el("div", { class: "pairs" });
      (r.contrast || []).forEach(function (p) {
        pairs.appendChild(D.el("div", { class: "pair" }, [
          D.el("span", { class: "pair__a", style: "background:" + p.fg }),
          D.el("span", { class: "pair__b", style: "background:" + p.bg }),
          D.el("span", { class: "pair__txt", text: p.label + ": " + p.ratio + " — " +
            (p.aaa ? "AAA" : p.aa ? "AA" : p.aaLarge ? "AA كبير" : "دون الحد") })
        ]));
      });
      swatchHost.appendChild(D.el("h3", { class: "section__title", text: "أزواج التباين" }));
      swatchHost.appendChild(pairs);

      D.clear(rampHost);
      var sc = H.scale(st.base, 9);
      [["tints", "تفتيح"], ["shades", "تعتيم"], ["tones", "تخفيف"]].forEach(function (pair) {
        var strip = D.el("div", { class: "ramp" });
        strip.appendChild(D.el("span", { class: "ramp__label", text: pair[1] }));
        var bar = D.el("div", { class: "ramp__bar" });
        sc[pair[0]].forEach(function (hex) {
          var cell = D.el("button", { class: "ramp__cell", type: "button", style: "background:" + hex, title: hex });
          cell.addEventListener("click", function () { copyText(hex.toUpperCase(), "نُسخ " + hex.toUpperCase()); });
          bar.appendChild(cell);
        });
        strip.appendChild(bar);
        rampHost.appendChild(strip);
      });
      A.icons.paint(swatchHost);
      A.icons.paint(rampHost);
    }

    async function exportPalette() {
      var payload = { palette: st.result, css: H.toCss(st.result.colors), at: new Date().toISOString() };
      var r = await A.files.saveJson("artisan-palette-" + st.mode + ".json", payload);
      UI.toast(r.ok ? "تم تصدير اللوحة" : "تعذّر التصدير", r.ok ? "ok" : "error");
    }

    function copyCss() { copyText(H.toCss(st.result.colors), "نُسخت متغيرات CSS"); }

    generate();
    ctx.inspector(D.el("div", { class: "insp" }, [
      D.el("h4", { class: "insp__title", text: "اللوحة الحالية" }),
      D.el("div", { class: "insp__row" }, [D.el("span", { text: "النمط" }), D.el("strong", { text: st.result.modeAr })]),
      D.el("div", { class: "insp__row" }, [D.el("span", { text: "المزاج" }), D.el("strong", { text: st.result.moodAr })]),
      D.el("div", { class: "insp__row" }, [D.el("span", { text: "المقفلة" }), D.el("strong", { text: String(Object.keys(st.locks).length) })]),
      D.el("p", { class: "insp__text", text: "كل الألوان مشتقة رياضيًا من اللون الأساسي داخل الجهاز؛ لا صور ولا خدمات ألوان خارجية." })
    ]));
  }

  A.modules.register({ id: "harmony", ar: "تناغم الألوان", icon: "palette", group: "create", mount: mount });
})();
