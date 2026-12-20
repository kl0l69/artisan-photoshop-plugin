/* ARTISAN — smart color lab: looks, manual grade, harmony, match, WCAG. */
(function () {
  "use strict";
  var A = window.ARTISAN, D = A.dom, C = A.controls, UI = A.ui;

  function mount(root, ctx) {
    var st = { look: "cinematic", strength: 100, controls: {}, fg: "#f2f5fa", bg: "#12151a", big: false, sample: null };
    var wrap = D.el("div", { class: "page page--color" });

    wrap.appendChild(D.el("header", { class: "page__head" }, [
      D.el("div", {}, [D.el("h1", { class: "page__title", text: "مختبر الألوان" }),
        D.el("p", { class: "page__sub", text: "22 لوكًا + تحكم كامل + تناسق + تباين WCAG" })]),
      D.el("div", { class: "page__actions" }, [
        C.button({ label: "مطابقة لون صورة", icon: "eye", onClick: matchImage }),
        C.button({ label: "تطبيق على الطبقة", icon: "plus", variant: "primary", onClick: apply })
      ])
    ]));

    /* looks */
    var lookHost = D.el("div", { class: "looks" });
    A.grades.LOOKS.forEach(function (look) {
      var sw = swatch(look.id);
      var b = D.el("button", { class: "look" + (look.id === st.look ? " is-active" : ""), type: "button" }, [
        D.el("span", { class: "look__swatch", style: { background: "linear-gradient(135deg," + sw[0] + "," + sw[1] + ")" } }),
        D.el("span", { class: "look__name", text: look.ar })
      ]);
      b.addEventListener("click", function () {
        st.look = look.id;
        D.qsa(".look", lookHost).forEach(function (x) { x.classList.remove("is-active"); });
        b.classList.add("is-active");
        draw();
      });
      lookHost.appendChild(b);
    });
    wrap.appendChild(UI.section("اللوكات", lookHost));

    /* a look's swatch is produced by running the look on two reference colours,
       so the preview cannot drift away from what the look actually does */
    /* the look's own controls and the user's manual controls are compiled into
       one table; the preview and the document both read that table */
    function lookTable(lookId, extra) {
      var look = A.grades.lookById(lookId);
      var controls = Object.assign({}, look ? look.c : {}, extra || {});
      return { lut: A.grades.buildLUT(controls).lut, controls: controls };
    }

    function swatch(lookId) {
      var t = lookTable(lookId, {});
      var pairs = [[38, 58, 92], [242, 226, 198]];
      return pairs.map(function (c) {
        var buf = new Uint8Array([c[0], c[1], c[2], 255]);
        A.grades.applyToBuffer(buf, t.lut, t.controls);
        return "#" + [buf[0], buf[1], buf[2]].map(function (v) {
          var h = Math.round(v).toString(16); return h.length === 1 ? "0" + h : h;
        }).join("");
      });
    }

    /* before/after */
    var preview = D.el("div", { class: "preview preview--compare" });
    var controlsHost = D.el("div", { class: "panel" });
    var harmonyHost = D.el("div", { class: "panel" });
    var wcagHost = D.el("div", { class: "panel" });

    wrap.appendChild(D.el("div", { class: "cols" }, [
      D.el("div", {}, [D.el("h4", { class: "panel__title", text: "قبل / بعد" }), preview,
        C.slider({ label: "شدة اللوك", min: 0, max: 100, value: st.strength, unit: "%", onInput: function (v) { st.strength = v; draw(); } })]),
      D.el("div", {}, [D.el("h4", { class: "panel__title", text: "تحكم يدوي" }), controlsHost])
    ]));

    var CONTROLS = [
      { k: "temperature", ar: "حرارة", min: -100, max: 100 },
      { k: "tint", ar: "صبغة", min: -100, max: 100 },
      { k: "exposure", ar: "تعريض", min: -100, max: 100 },
      { k: "contrast", ar: "تباين", min: -100, max: 100 },
      { k: "highlights", ar: "إضاءة عالية", min: -100, max: 100 },
      { k: "shadows", ar: "ظلال", min: -100, max: 100 },
      { k: "whites", ar: "أبيض", min: -100, max: 100 },
      { k: "blacks", ar: "أسود", min: -100, max: 100 },
      { k: "vibrance", ar: "حيوية", min: -100, max: 100 },
      { k: "saturation", ar: "تشبع", min: -100, max: 100 },
      { k: "gamma", ar: "جاما", min: -100, max: 100 }
    ];
    CONTROLS.forEach(function (c) {
      controlsHost.appendChild(C.slider({ label: c.ar, min: c.min, max: c.max, value: 0, onInput: function (v) {
        st.controls[c.k] = v; draw();
      } }));
    });
    controlsHost.appendChild(C.button({ label: "تصفير التحكم", icon: "refresh", variant: "ghost", onClick: function () {
      st.controls = {};
      D.qsa(".control--slider input", controlsHost).forEach(function (i) { i.value = 0; });
      D.qsa(".slider__value", controlsHost).forEach(function (s) { s.textContent = "0"; });
      draw();
    } }));

    /* harmony */
    harmonyHost.appendChild(D.el("h4", { class: "panel__title", text: "تناسق الألوان" }));
    harmonyHost.appendChild(C.color({ label: "اللون الأساسي", value: "#3d7bff", onInput: function (v) { st.base = v; drawHarmony(); } }));
    var harmList = D.el("div", { class: "swatches" });
    harmonyHost.appendChild(harmList);

    /* wcag */
    wcagHost.appendChild(D.el("h4", { class: "panel__title", text: "تحليل التباين" }));
    wcagHost.appendChild(C.color({ label: "لون النص", value: st.fg, onInput: function (v) { st.fg = v; drawWcag(); } }));
    wcagHost.appendChild(C.color({ label: "لون الخلفية", value: st.bg, onInput: function (v) { st.bg = v; drawWcag(); } }));
    wcagHost.appendChild(C.toggle({ label: "نص كبير (≥ 18pt)", checked: false, onChange: function (v) { st.big = v; drawWcag(); } }));
    var wcagOut = D.el("div", { class: "wcag" });
    wcagHost.appendChild(wcagOut);

    wrap.appendChild(D.el("div", { class: "cols cols--3" }, [harmonyHost, wcagHost,
      D.el("div", { class: "panel" }, [D.el("h4", { class: "panel__title", text: "عن اللوكات" }),
        D.el("p", { class: "insp__text", text: "كل لوك جدول تحويل 256 قيمة لكل قناة، مطبَّق رياضيًا على بكسلات الطبقة. الشدة تمزج بين الأصل والنتيجة، فهي قابلة للعكس تمامًا." })])]));
    root.appendChild(wrap);

    function sampleBuffer() {
      if (st.sample) return st.sample;
      var b = A.raster.buffer(360, 240);
      var g = A.raster.linearGradient(b, 0, 0, 0, b.h, [
        [0, 24, 28, 40, 1], [0.45, 96, 88, 120, 1], [0.7, 210, 150, 110, 1], [1, 246, 240, 226, 1]
      ]);
      A.raster.fillCircle(b, 90, 80, 34, 250, 244, 230, 0.95);
      A.raster.fillCircle(b, 250, 150, 46, 40, 60, 110, 0.9);
      A.raster.fillRect(b, 0, 190, b.w, 50, 30, 34, 44, 0.85);
      return b;
    }

    function draw() {
      var src = sampleBuffer();
      var t = lookTable(st.look, st.controls);
      var out = A.raster.cloneBuffer(src);
      A.grades.applyToBuffer(out.data, t.lut, t.controls);
      var mixed = A.raster.cloneBuffer(src);
      var k = A.util.clamp(st.strength / 100, 0, 1);
      for (var i = 0; i < mixed.data.length; i++) {
        mixed.data[i] = Math.round(src.data[i] * (1 - k) + out.data[i] * k);
        mixed.data[i + 1] = Math.round(src.data[i + 1] * (1 - k) + out.data[i + 1] * k);
        mixed.data[i + 2] = Math.round(src.data[i + 2] * (1 - k) + out.data[i + 2] * k);
      }
      var sheet = A.raster.buffer(src.w * 2 + 10, src.h);
      A.raster.clear(sheet, 12, 13, 16, 255);
      A.raster.draw(sheet, src, 0, 0, 1);
      A.raster.draw(sheet, mixed, src.w + 10, 0, 1);
      D.clear(preview);
      preview.appendChild(UI.canvasView(sheet));
    }

    function drawHarmony() {
      D.clear(harmList);
      var h = A.color.harmony(st.base || "#3d7bff");
      var groups = [["الأساس", [h.base]], ["مكمّل", h.complementary], ["متشابه", h.analogous],
        ["ثلاثي", h.triadic], ["تمييز", h.accent]];
      groups.forEach(function (g) {
        harmList.appendChild(D.el("span", { class: "swatch__group", text: g[0] }));
        g[1].forEach(function (hex) {
          harmList.appendChild(D.el("div", { class: "swatch", title: hex }, [
            D.el("span", { class: "swatch__color", style: { background: hex } }),
            D.el("span", { class: "swatch__hex", text: String(hex).toUpperCase() })
          ]));
        });
      });
    }

    function drawWcag() {
      D.clear(wcagOut);
      var fg = A.color.hexToRgb(st.fg), bg = A.color.hexToRgb(st.bg);
      var ratio = A.color.contrastRatio(fg, bg);
      var verdict = A.color.wcag(ratio, st.big);
      var vss = A.color.visualSeparation(fg, bg);
      wcagOut.appendChild(D.el("div", { class: "wcag__sample", style: { background: st.bg, color: st.fg } },
        [D.el("span", { text: "نموذج نص عربي Abc 123" })]));
      wcagOut.appendChild(D.el("div", { class: "insp__row" }, [D.el("span", { text: "نسبة التباين" }), D.el("strong", { text: (Math.round(ratio * 100) / 100) + ":1" })]));
      wcagOut.appendChild(D.el("div", { class: "insp__row" }, [D.el("span", { text: "WCAG AA" }), D.el("strong", { text: verdict.aa ? "ناجح" : "راسب" })]));
      wcagOut.appendChild(D.el("div", { class: "insp__row" }, [D.el("span", { text: "WCAG AAA" }), D.el("strong", { text: verdict.aaa ? "ناجح" : "راسب" })]));
      wcagOut.appendChild(D.el("div", { class: "insp__row" }, [D.el("span", { text: "مؤشر الفصل البصري" }), D.el("strong", { text: vss.score + "/100 (" + vss.band + ")" })]));
      wcagOut.appendChild(D.el("p", { class: "insp__note", text: "مؤشر الفصل البصري مقياس داخلي للإضافة وليس معيار WCAG." }));
    }

    function apply() {
      var t = lookTable(st.look, st.controls);
      var lut = t.lut;
      var k = A.util.clamp(st.strength / 100, 0, 1);
      var res = ctx.ps.applyToActiveLayer(function (buf) {
        var out = A.raster.cloneBuffer(buf);
        A.grades.applyToBuffer(out.data, lut, t.controls);
        for (var i = 0; i < buf.data.length; i += 4) {
          buf.data[i] = Math.round(buf.data[i] * (1 - k) + out.data[i] * k);
          buf.data[i + 1] = Math.round(buf.data[i + 1] * (1 - k) + out.data[i + 1] * k);
          buf.data[i + 2] = Math.round(buf.data[i + 2] * (1 - k) + out.data[i + 2] * k);
        }
        return buf;
      }, { label: "ARTISAN: لوك لوني" });
      if (!res || !res.ok) { UI.toast("اختر طبقة بكسل أولًا", "warn"); return; }
      ctx.recent({ title: "لوك " + st.look, kind: "الألوان" });
      UI.toast("تم تطبيق اللوك على الطبقة النشطة", "ok");
    }

    async function matchImage() {
      var file = await A.files.pickFile("image");
      if (!file) return;
      var im = new Image();
      await new Promise(function (res) { im.onload = res; im.onerror = res; im.src = file.data; });
      var c = document.createElement("canvas");
      c.width = 120; c.height = 120;
      var g = c.getContext("2d");
      g.drawImage(im, 0, 0, 120, 120);
      var data = g.getImageData(0, 0, 120, 120).data;
      var pal = A.color.dominantColors(data, 120, 120, 5);
      st.controls.temperature = (pal[0] ? (pal[0].rgb.r - pal[0].rgb.b) / 3 : 0);
      draw();
      UI.toast("تم تحليل صورة المرجع وضبط الحرارة على أساسها", "ok");
    }

    ctx.inspector(D.el("div", { class: "insp" }, [
      D.el("h4", { class: "insp__title", text: "اللوك الحالي" }),
      D.el("div", { class: "insp__row" }, [D.el("span", { text: "اللوك" }), D.el("strong", { text: st.look })]),
      D.el("div", { class: "insp__row" }, [D.el("span", { text: "الشدة" }), D.el("strong", { text: st.strength + "%" })]),
      D.el("p", { class: "insp__text", text: "التطبيق يقرأ بكسلات الطبقة ويعيد كتابتها داخل executeAsModal، ويحفظ الشفافية كما هي." })
    ]));

    draw(); drawHarmony(); drawWcag();
    A.icons.paint(wrap);
  }

  A.modules.register({ id: "color", ar: "مختبر الألوان", icon: "palette", group: "refine", mount: mount });
})();
