/* ARTISAN — texture and overlay lab. */
(function () {
  "use strict";
  var A = window.ARTISAN, D = A.dom, C = A.controls, UI = A.ui;

  var BLENDS = [
    { value: "normal", label: "عادي" }, { value: "multiply", label: "ضرب" }, { value: "screen", label: "شاشة" },
    { value: "overlay", label: "تراكب" }, { value: "softLight", label: "ضوء ناعم" }, { value: "linearDodge", label: "إضافة" },
    { value: "difference", label: "فرق" }
  ];

  function mount(root, ctx) {
    var st = { type: "grain", intensity: 55, scale: 1, seed: 12, color: "#ffffff", blend: "overlay", opacity: 80 };
    var preview = D.el("div", { class: "preview" });
    var wrap = D.el("div", { class: "page page--textures" });

    wrap.appendChild(D.el("header", { class: "page__head" }, [
      D.el("div", {}, [D.el("h1", { class: "page__title", text: "الملمس والإضاءة" }),
        D.el("p", { class: "page__sub", text: "18 ملمسًا إجرائيًا + انحراف لوني وجليتش، كلها محلية" })]),
      D.el("div", { class: "page__actions" }, [
        C.button({ label: "تصدير PNG", icon: "download", onClick: exportPng }),
        C.button({ label: "تطبيق كطبقة", icon: "plus", variant: "primary", onClick: apply })
      ])
    ]));

    var groups = {};
    A.textures.TYPES.forEach(function (t) { (groups[t.group] = groups[t.group] || []).push(t); });
    var picker = D.el("div", { class: "tex-picker" });
    Object.keys(groups).forEach(function (g) {
      picker.appendChild(D.el("div", { class: "tex-group" }, [
        D.el("h4", { class: "tex-group__title", text: groupName(g) }),
        D.el("div", { class: "tex-grid" }, groups[g].map(function (t) {
          var b = D.el("button", { class: "tex" + (t.id === st.type ? " is-active" : ""), type: "button" }, [
            D.el("span", { class: "tex__swatch", "data-type": t.id }),
            D.el("span", { class: "tex__name", text: t.ar })
          ]);
          b.addEventListener("click", function () {
            st.type = t.id;
            D.qsa(".tex", picker).forEach(function (x) { x.classList.remove("is-active"); });
            b.classList.add("is-active");
            draw();
          });
          return b;
        }))
      ]));
    });

    var controls = D.el("div", { class: "panel" }, [
      D.el("h4", { class: "panel__title", text: "الضبط" }),
      C.slider({ label: "الشدة", min: 0, max: 100, value: st.intensity, onInput: function (v) { st.intensity = v; draw(); } }),
      C.slider({ label: "المقياس", min: 0.3, max: 4, step: 0.1, value: st.scale, decimals: 1, onInput: function (v) { st.scale = v; draw(); } }),
      C.slider({ label: "البذرة", min: 1, max: 99, value: st.seed, onInput: function (v) { st.seed = v; draw(); } }),
      C.color({ label: "اللون", value: st.color, onInput: function (v) { st.color = v; draw(); } }),
      C.select({ label: "وضع الدمج", value: st.blend, options: BLENDS, onChange: function (v) { st.blend = v; } }),
      C.slider({ label: "الشفافية", min: 0, max: 100, value: st.opacity, unit: "%", onInput: function (v) { st.opacity = v; } })
    ]);

    var right = D.el("div", { class: "panel" }, [
      D.el("h4", { class: "panel__title", text: "معاينة على خلفية داكنة وفاتحة" }),
      preview
    ]);

    wrap.appendChild(D.el("div", { class: "cols cols--2" }, [D.el("div", {}, [picker]), right]));
    wrap.appendChild(D.el("div", { class: "cols" }, [controls]));
    root.appendChild(wrap);

    function groupName(g) {
      return { noise: "ضجيج وتفاصيل", material: "مواد", graphic: "جرافيك", atmosphere: "أجواء", light: "ضوء" }[g] || g;
    }

    function renderTexture(size) {
      return A.textures.generate({ type: st.type, size: size, intensity: st.intensity, scale: st.scale,
        seed: st.seed, color: st.color });
    }

    function draw() {
      var size = 360;
      var tex = renderTexture(size);
      var sheet = A.raster.buffer(size * 2 + 12, size);
      A.raster.clear(sheet, 12, 13, 16, 255);
      /* dark half */
      A.raster.fillRect(sheet, 0, 0, size, size, 22, 24, 30, 255);
      A.raster.fillRect(sheet, size + 12, 0, size, size, 236, 236, 240, 255);
      var a = A.util.clamp(st.opacity / 100, 0, 1);
      for (var y = 0; y < size; y++) for (var x = 0; x < size; x++) {
        var i = A.raster.idx(tex, x, y);
        var al = (tex.data[i + 3] / 255) * a;
        if (al <= 0) continue;
        A.raster.blend(sheet, x, y, tex.data[i], tex.data[i + 1], tex.data[i + 2], al);
        A.raster.blend(sheet, size + 12 + x, y, tex.data[i], tex.data[i + 1], tex.data[i + 2], al);
      }
      D.clear(preview);
      preview.appendChild(UI.canvasView(sheet));
    }

    function apply() {
      if (!ctx.ps.hasDocument()) ctx.ps.createDocument({ width: 1600, height: 1200 });
      var doc = ctx.ps.getDocument();
      var tex = renderTexture(Math.min(2048, Math.max(256, Math.round(Math.min(doc.width, doc.height)))));
      ctx.ps.createPixelLayer(tex, { name: "ملمس: " + st.type, blendMode: st.blend, opacity: st.opacity });
      ctx.recent({ title: "ملمس " + st.type, kind: "الملمس" });
      UI.toast("تمت إضافة الملمس كطبقة (" + st.blend + ")", "ok");
    }

    async function exportPng() {
      var tex = renderTexture(1024);
      var r = await A.files.saveBinary("artisan-texture-" + st.type + ".png", A.png.encode(tex.data, tex.w, tex.h), "image/png");
      UI.toast(r.ok ? "تم التصدير" : "تعذّر التصدير", r.ok ? "ok" : "error");
    }

    ctx.inspector(D.el("div", { class: "insp" }, [
      D.el("h4", { class: "insp__title", text: "الملمس" }),
      D.el("div", { class: "insp__row" }, [D.el("span", { text: "النوع" }), D.el("strong", { text: st.type })]),
      D.el("div", { class: "insp__row" }, [D.el("span", { text: "الدمج" }), D.el("strong", { text: st.blend })]),
      D.el("p", { class: "insp__text", text: "الملمس يُرسم بكسلًا بكسل من دالة ضجيج محددة البذرة، لذلك النتيجة قابلة للتكرار بالضبط." })
    ]));

    draw();
    A.icons.paint(wrap);
    D.qsa(".tex__swatch", wrap).forEach(function (n) {
      var t = n.getAttribute("data-type");
      var b = A.textures.generate({ type: t, size: 48, intensity: 70, scale: 1, seed: 3, color: "#ffffff" });
      n.style.backgroundImage = "url(" + A.files.dataUrl("image/png", A.png.encode(b.data, b.w, b.h)) + ")";
    });
  }

  A.modules.register({ id: "textures", ar: "الملمس والإضاءة", icon: "texture", group: "refine", mount: mount });
})();
