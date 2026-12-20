/* ARTISAN — Color Harmony Lab: generate, lock, and send palettes. */
(function () {
  "use strict";
  var A = window.ARTISAN, D = A.dom, C = A.controls, UI = A.ui;

  function mount(root, ctx) {
    var H = A.harmony;
    var st = { base: "#2F6F6B", mode: "analogous", mood: "calm", roles: 5, locked: [], palette: null, history: [] };
    var swatchHost = D.el("div", { class: "pal__swatches" });
    var rampHost = D.el("div", { class: "pal__ramps" });
    var wrap = D.el("div", { class: "page page--harmony" });

    wrap.appendChild(D.el("header", { class: "page__head" }, [
      D.el("div", {}, [D.el("h1", { class: "page__title", text: "مختبر التناغم اللوني" }),
        D.el("p", { class: "page__sub", text: "سبعة أنماط تناغم، سبع حالات مزاجية، أدوار قابلة للقفل والتبديل" })]),
      D.el("div", { class: "page__actions" }, [
        C.button({ label: "توليد", icon: "refresh", variant: "primary", onClick: generate }),
        C.button({ label: "تصدير", icon: "download", onClick: exportPalette }),
        C.button({ label: "إرسال للوحة", icon: "layers", onClick: sendToBoard })
      ])
    ]));

    var baseField = C.text({ label: "اللون الأساسي", value: st.base, onInput: function (v) {
      if (/^#[0-9a-f]{6}$/i.test(v.trim())) { st.base = v.trim(); generate(); }
    } });
    var colorInput = D.el("input", { type: "color", class: "input--color", value: st.base, "aria-label": "منتقي اللون" });
    colorInput.addEventListener("input", function () { st.base = colorInput.value; baseField.setValue(st.base); generate(); });

    wrap.appendChild(D.el("section", { class: "panel" }, [
      D.el("div", { class: "panel__row" }, [
        D.el("div", { class: "field" }, [D.el("label", { class: "field__label", text: "اللون الأساسي" }), colorInput]),
        baseField,
        C.select({ label: "نمط التناغم", value: st.mode,
          options: H.MODES.map(function (m) { return { value: m.id, label: m.ar }; }),
          onChange: function (v) { st.mode = v; generate(); } }),
        C.select({ label: "المزاج", value: st.mood,
          options: H.MOODS.map(function (m) { return { value: m.id, label: m.ar }; }),
          onChange: function (v) { st.mood = v; generate(); } }),
        C.select({ label: "عدد الأدوار", value: String(st.roles),
          options: [3, 4, 5, 6].map(function (n) { return { value: String(n), label: String(n) }; }),
          onChange: function (v) { st.roles = Number(v); generate(); } })
      ]),
      D.el("p", { class: "panel__hint", text: "اقفل أي لون لتثبيته أثناء التوليد. النقر على اللون ينسخ كوده، والضغط على «تباين» يفحص نسبة التباين مع النص." })
    ]));

    wrap.appendChild(swatchHost);
    wrap.appendChild(D.el("h3", { class: "section__title", text: "تدرجات مشتقة" }));
    wrap.appendChild(rampHost);
    root.appendChild(wrap);

    function generate() {
      var locked = st.locked.map(function (i) { return st.palette && st.palette[i] ? st.palette[i] : null; });
      st.palette = H.build({ base: st.base, mode: st.mode, mood: st.mood, count: st.roles, locked: locked });
      if (st.palette.length) st.history.unshift(st.palette.slice());
      st.history = st.history.slice(0, 6);
      render();
    }

    async function copyHex(hex) {
      try {
        if (navigator.clipboard) await navigator.clipboard.writeText(hex);
        UI.toast("نُسخ " + hex, "ok", 1400);
      } catch (e) { UI.toast("الكود: " + hex, "warn"); }
    }

    function render() {
      D.clear(swatchHost);
      var p = st.palette || [];
      var row = D.el("div", { class: "swatches" });
      p.forEach(function (hex, i) {
        var role = (H.ROLES[st.roles] || [])[i] || { ar: "لون", en: "color" };
        var lock = st.locked.indexOf(i) >= 0;
        var sw = D.el("div", { class: "swatch" + (lock ? " is-locked" : ""), style: "background:" + hex });
        sw.appendChild(D.el("div", { class: "swatch__body" }, [
          D.el("span", { class: "swatch__role", text: role.ar }),
          D.el("code", { class: "swatch__hex", text: hex.toUpperCase() }),
          D.el("span", { class: "swatch__contrast", text: "تباين النص: " + H.contrast(hex).ratio.toFixed(2) + " (" + H.contrast(hex).level + ")" })
        ]));
        sw.appendChild(D.el("div", { class: "swatch__acts" }, [
          C.button({ label: "", icon: "copy", variant: "ghost", onClick: function (e) { e.stopPropagation(); copyHex(hex); } }),
          C.button({ label: "", icon: lock ? "lock" : "unlock", variant: "ghost", onClick: function (e) {
            e.stopPropagation();
            var k = st.locked.indexOf(i);
            if (k >= 0) st.locked.splice(k, 1); else st.locked.push(i);
            render();
          } })
        ]));
        sw.addEventListener("click", function () { copyHex(hex); });
        row.appendChild(sw);
      });
      swatchHost.appendChild(row);

      D.clear(rampHost);
      var ramps = H.ramps(st.base);
      Object.keys(ramps).forEach(function (key) {
        var strip = D.el("div", { class: "ramp" });
        strip.appendChild(D.el("span", { class: "ramp__label", text: key === "tints" ? "تفتيح" : key === "shades" ? "تعتيم" : "تخفيف" }));
        var bar = D.el("div", { class: "ramp__bar" });
        ramps[key].forEach(function (hex) {
          var cell = D.el("button", { class: "ramp__cell", type: "button", style: "background:" + hex, title: hex });
          cell.addEventListener("click", function () { copyHex(hex); });
          bar.appendChild(cell);
        });
        strip.appendChild(bar);
        rampHost.appendChild(strip);
      });

      var pairs = H.pairs(st.palette || []);
      if (pairs.length) {
        var list = D.el("div", { class: "pairs" });
        pairs.slice(0, 6).forEach(function (pr) {
          list.appendChild(D.el("div", { class: "pair" }, [
            D.el("span", { class: "pair__a", style: "background:" + pr.fg }),
            D.el("span", { class: "pair__b", style: "background:" + pr.bg }),
            D.el("span", { class: "pair__txt", text: pr.fg + " على " + pr.bg + " — " + pr.ratio.toFixed(2) + " " + pr.level })
          ]));
        });
        rampHost.appendChild(D.el("h4", { class: "section__sub", text: "أزواج جاهزة للتحقق" }));
        rampHost.appendChild(list);
      }
      A.icons.paint(swatchHost);
      A.icons.paint(rampHost);
    }

    async function exportPalette() {
      var payload = { format: "artisan-palette", version: 1, base: st.base, mode: st.mode, mood: st.mood,
        palette: st.palette, css: H.toCss(st.palette || []), at: new Date().toISOString() };
      var r = await A.files.saveJson("artisan-palette-" + st.mode + ".json", payload);
      UI.toast(r.ok ? "تم تصدير اللوحة" : "تعذّر التصدير", r.ok ? "ok" : "error");
    }

    function sendToBoard() {
      if (!A.board || !A.board.applyPalette) { UI.toast("لوحة الألوان غير متاحة", "warn"); return; }
      A.board.applyPalette(st.palette || []);
      UI.toast("أُرسلت اللوحة إلى لوحة الألوان", "ok");
    }

    generate();
    ctx.inspector(D.el("div", { class: "insp" }, [
      D.el("h4", { class: "insp__title", text: "اللوحة الحالية" }),
      D.el("div", { class: "insp__row" }, [D.el("span", { text: "النمط" }), D.el("strong", { text: (H.MODES.filter(function (m) { return m.id === st.mode; })[0] || {}).ar || st.mode })]),
      D.el("div", { class: "insp__row" }, [D.el("span", { text: "المقفلة" }), D.el("strong", { text: String(st.locked.length) })]),
      D.el("p", { class: "insp__text", text: "كل الألوان مشتقة رياضيًا من اللون الأساسي داخل الجهاز؛ لا صور ولا خدمات ألوان خارجية." })
    ]));
  }

  A.modules.register({ id: "harmony", ar: "تناغم الألوان", icon: "palette", group: "create", mount: mount });
})();
