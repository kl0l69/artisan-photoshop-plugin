/* ARTISAN — advanced brush studio. */
(function () {
  "use strict";
  var A = window.ARTISAN, D = A.dom, C = A.controls, UI = A.ui;

  function mount(root, ctx) {
    var st = { size: 42, hardness: 0.7, flow: 85, spacing: 0.18, scatter: 20, sizeJitter: 25, angleJitter: 40,
      color: "#7cc4ff", seed: 5 };
    var preview = D.el("div", { class: "preview" });
    var wrap = D.el("div", { class: "page page--brush" });

    wrap.appendChild(D.el("header", { class: "page__head" }, [
      D.el("div", {}, [D.el("h1", { class: "page__title", text: "استوديو الفرش" }),
        D.el("p", { class: "page__sub", text: "فرشاة تُبنى رياضيًا مع ديناميكية حقيقية، وتُصدَّر كصورة وقناع" })]),
      D.el("div", { class: "page__actions" }, [
        C.button({ label: "تصدير PNG", icon: "download", onClick: exportPng }),
        C.button({ label: "ارسم عيّنة", icon: "brush", variant: "primary", onClick: paint })
      ])
    ]));

    var controls = D.el("div", { class: "panel" });
    controls.appendChild(C.slider({ label: "الحجم", min: 4, max: 200, value: st.size, onInput: function (v) { st.size = v; draw(); } }));
    controls.appendChild(C.slider({ label: "الصلابة", min: 0, max: 1, step: 0.01, decimals: 2, value: st.hardness, onInput: function (v) { st.hardness = v; draw(); } }));
    controls.appendChild(C.slider({ label: "التدفق", min: 5, max: 100, value: st.flow, unit: "%", onInput: function (v) { st.flow = v; draw(); } }));
    controls.appendChild(C.slider({ label: "التباعد", min: 0.02, max: 1, step: 0.01, decimals: 2, value: st.spacing, onInput: function (v) { st.spacing = v; draw(); } }));
    controls.appendChild(C.slider({ label: "التناثر", min: 0, max: 100, value: st.scatter, onInput: function (v) { st.scatter = v; draw(); } }));
    controls.appendChild(C.slider({ label: "تغيّر الحجم", min: 0, max: 100, value: st.sizeJitter, onInput: function (v) { st.sizeJitter = v; draw(); } }));
    controls.appendChild(C.slider({ label: "تغيّر الزاوية", min: 0, max: 100, value: st.angleJitter, onInput: function (v) { st.angleJitter = v; draw(); } }));
    controls.appendChild(C.color({ label: "اللون", value: st.color, onInput: function (v) { st.color = v; draw(); } }));

    wrap.appendChild(D.el("div", { class: "cols" }, [controls, D.el("div", { class: "panel" }, [
      D.el("h4", { class: "panel__title", text: "معاينة السكتش" }), preview,
      D.el("p", { class: "insp__text", text: "المعاينة تُرسم بنفس محرك الفرشاة المستخدم في المستند: ختم دائري متدرّج على مسار مع ديناميكية." })
    ])]));
    root.appendChild(wrap);

    function stamp(b, x, y, r, alpha, angle) {
      var rgb = A.color.hexToRgb(st.color);
      var hard = st.hardness;
      for (var py = Math.floor(y - r); py <= Math.ceil(y + r); py++) {
        for (var px = Math.floor(x - r); px <= Math.ceil(x + r); px++) {
          if (px < 0 || py < 0 || px >= b.w || py >= b.h) continue;
          var dx = px - x, dy = py - y;
          if (angle) {
            var ca = Math.cos(angle), sa = Math.sin(angle);
            var rx = dx * ca - dy * sa, ry = dx * sa + dy * ca;
            dx = rx; dy = ry;
          }
          var d = Math.sqrt(dx * dx + dy * dy) / r;
          if (d > 1) continue;
          var a = d <= hard ? 1 : Math.max(0, 1 - (d - hard) / (1 - hard));
          a = a * alpha;
          if (a <= 0.002) continue;
          A.raster.blend(b, px, py, rgb.r, rgb.g, rgb.b, a);
        }
      }
    }

    function stroke(b, path) {
      var rnd = A.util.rng(st.seed);
      var flow = st.flow / 100;
      for (var i = 1; i < path.length; i++) {
        var p0 = path[i - 1], p1 = path[i];
        var dist = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
        var step = Math.max(1, st.size * st.spacing);
        var n = Math.max(1, Math.ceil(dist / step));
        for (var k = 0; k < n; k++) {
          var t = k / n;
          var x = p0[0] + (p1[0] - p0[0]) * t;
          var y = p0[1] + (p1[1] - p0[1]) * t;
          var sc = (st.scatter / 100) * st.size * 1.6;
          x += (rnd() - 0.5) * sc;
          y += (rnd() - 0.5) * sc;
          var jr = 1 + ((rnd() - 0.5) * 2 * st.sizeJitter) / 100;
          var r = Math.max(1, (st.size / 2) * jr);
          var ang = ((rnd() - 0.5) * 2 * st.angleJitter * Math.PI) / 180;
          stamp(b, x, y, r, flow * (0.55 + 0.45 * rnd()), ang);
        }
      }
    }

    function samplePath(w, h) {
      var pts = [];
      for (var i = 0; i <= 60; i++) {
        var t = i / 60;
        pts.push([60 + t * (w - 120), h / 2 + Math.sin(t * Math.PI * 2.2) * (h * 0.24) * (1 - t * 0.35)]);
      }
      return pts;
    }

    function render() {
      var b = A.raster.buffer(640, 320);
      stroke(b, samplePath(b.w, b.h));
      return b;
    }

    function draw() {
      var b = render();
      var sheet = A.raster.buffer(b.w, b.h);
      A.raster.clear(sheet, 16, 18, 24, 255);
      A.raster.draw(sheet, b, 0, 0, 1);
      D.clear(preview);
      preview.appendChild(UI.canvasView(sheet));
    }

    function paint() {
      if (!ctx.ps.hasDocument()) ctx.ps.createDocument({ width: 1600, height: 1200 });
      var doc = ctx.ps.getDocument();
      var b = A.raster.buffer(doc.width, doc.height);
      stroke(b, samplePath(b.w, b.h));
      ctx.ps.createPixelLayer(b, { name: "فرشاة ARTISAN" });
      ctx.recent({ title: "سكتش فرشاة", kind: "الفرش" });
      UI.toast("تم الرسم في طبقة جديدة", "ok");
    }

    async function exportPng() {
      var b = render();
      var r = await A.files.saveBinary("artisan-brush.png", A.png.encode(b.data, b.w, b.h), "image/png");
      UI.toast(r.ok ? "تم تصدير الفرشاة كصورة" : "تعذّر التصدير", r.ok ? "ok" : "error");
    }

    ctx.inspector(D.el("div", { class: "insp" }, [
      D.el("h4", { class: "insp__title", text: "الفرشاة" }),
      D.el("div", { class: "insp__row" }, [D.el("span", { text: "الحجم" }), D.el("strong", { text: st.size + "px" })]),
      D.el("div", { class: "insp__row" }, [D.el("span", { text: "التدفق" }), D.el("strong", { text: st.flow + "%" })]),
      D.el("p", { class: "insp__note", text: "ملفات .ABR غير قابلة للكتابة عبر واجهة UXP، لذلك تُصدَّر الفرشاة كصورة وقناع جاهزين للاستخدام." })
    ]));

    draw();
    A.icons.paint(wrap);
  }

  A.modules.register({ id: "brush", ar: "استوديو الفرش", icon: "brush", group: "create", mount: mount });
})();
