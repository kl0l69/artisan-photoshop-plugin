/* ARTISAN — brush studio: a 90-preset library, a live parameter panel and a
   real stroke engine that paints into the document. */
(function () {
  "use strict";
  var A = window.ARTISAN, D = A.dom, C = A.controls, UI = A.ui;

  function mount(root, ctx) {
    var LIB = A.brushLib;
    var st = { size: 42, hardness: 0.7, flow: 85, spacing: 0.18, scatter: 20, sizeJitter: 25, angleJitter: 40,
      color: "#7cc4ff", seed: 5, tip: "round", category: "all", query: "", preset: null, favs: [] };
    var preview = D.el("div", { class: "preview" });
    var controls = D.el("div", { class: "panel" });
    var listHost = D.el("div", { class: "brushlib__list" });
    var wrap = D.el("div", { class: "page page--brush" });

    wrap.appendChild(D.el("header", { class: "page__head" }, [
      D.el("div", {}, [D.el("h1", { class: "page__title", text: "استوديو الفرش" }),
        D.el("p", { class: "page__sub", text: LIB.count + " فرشاة جاهزة في " + LIB.CATEGORIES.length + " فئة، ومعاينة حية تُرسم بمحرك الإضافة نفسه" })]),
      D.el("div", { class: "page__actions" }, [
        C.button({ label: "تصدير PNG", icon: "download", onClick: exportPng }),
        C.button({ label: "ارسم عيّنة", icon: "brush", variant: "primary", onClick: paint })
      ])
    ]));

    var chips = C.chips({ single: true, items: [{ label: "الكل", value: "all" }].concat(
      LIB.CATEGORIES.map(function (c) { return { label: c.ar, value: c.id }; })),
      onChange: function (v) { st.category = v; renderList(); } });
    var searchField = C.text({ placeholder: "ابحث باسم الفرشاة…", onInput: function (v) { st.query = v; renderList(); } });
    wrap.appendChild(D.el("div", { class: "toolbar" }, [chips, searchField,
      D.el("span", { class: "brushlib__count", text: "" }) ]));

    wrap.appendChild(D.el("div", { class: "brushlib" }, [
      D.el("div", { class: "brushlib__side" }, [
        D.el("h4", { class: "panel__title", text: "المكتبة" }),
        listHost
      ]),
      D.el("div", { class: "brushlib__main" }, [
        D.el("div", { class: "panel" }, [
          D.el("h4", { class: "panel__title", text: st.preset ? "الفرشاة: " + st.preset.name : "فرشاة مخصّصة" }),
          controls
        ]),
        D.el("div", { class: "panel" }, [
          D.el("h4", { class: "panel__title", text: "معاينة السكتش" }), preview,
          D.el("p", { class: "insp__text", text: "المعاينة تُرسم بنفس محرك الفرشاة المستخدم في المستند: ختم متدرّج على مسار مع ديناميكية." })
        ])
      ])
    ]));
    root.appendChild(wrap);

    function renderControls() {
      D.clear(controls);
      controls.appendChild(C.slider({ label: "الحجم", min: 4, max: 200, value: st.size, onInput: function (v) { st.size = v; draw(); } }));
      controls.appendChild(C.slider({ label: "الصلابة", min: 0, max: 1, step: 0.01, decimals: 2, value: st.hardness, onInput: function (v) { st.hardness = v; draw(); } }));
      controls.appendChild(C.slider({ label: "التدفق", min: 5, max: 100, value: st.flow, unit: "%", onInput: function (v) { st.flow = v; draw(); } }));
      controls.appendChild(C.slider({ label: "التباعد", min: 0.02, max: 1, step: 0.01, decimals: 2, value: st.spacing, onInput: function (v) { st.spacing = v; draw(); } }));
      controls.appendChild(C.slider({ label: "التناثر", min: 0, max: 100, value: st.scatter, onInput: function (v) { st.scatter = v; draw(); } }));
      controls.appendChild(C.slider({ label: "تغيّر الحجم", min: 0, max: 100, value: st.sizeJitter, onInput: function (v) { st.sizeJitter = v; draw(); } }));
      controls.appendChild(C.slider({ label: "تغيّر الزاوية", min: 0, max: 100, value: st.angleJitter, onInput: function (v) { st.angleJitter = v; draw(); } }));
      controls.appendChild(C.color({ label: "اللون", value: st.color, onInput: function (v) { st.color = v; draw(); } }));
    }

    function renderList() {
      D.clear(listHost);
      var q = st.query.toLowerCase();
      var items = LIB.all().filter(function (p) {
        if (st.category !== "all" && p.category !== st.category) return false;
        if (!q) return true;
        return p.name.toLowerCase().indexOf(q) >= 0 || p.categoryAr.indexOf(q) >= 0;
      });
      if (st.favs.length && st.category === "all" && !q) {
        items = items.slice().sort(function (a, b) {
          return (st.favs.indexOf(b.id) >= 0 ? 1 : 0) - (st.favs.indexOf(a.id) >= 0 ? 1 : 0);
        });
      }
      var count = D.qs(".brushlib__count", wrap);
      if (count) count.textContent = items.length + " فرشاة";
      items.forEach(function (p) {
        var row = D.el("button", { class: "brushlib__item" + (st.preset && st.preset.id === p.id ? " is-active" : ""), type: "button" }, [
          D.el("span", { class: "brushlib__name", text: p.name }),
          D.el("span", { class: "brushlib__cat", text: p.categoryAr }),
          D.el("span", { class: "brushlib__star" + (st.favs.indexOf(p.id) >= 0 ? " is-on" : ""), text: st.favs.indexOf(p.id) >= 0 ? "★" : "☆" })
        ]);
        row.addEventListener("click", function (e) {
          if (e.target.classList.contains("brushlib__star")) { toggleFav(p.id); return; }
          applyPreset(p);
        });
        listHost.appendChild(row);
      });
    }

    async function toggleFav(id) {
      var i = st.favs.indexOf(id);
      if (i >= 0) st.favs.splice(i, 1); else st.favs.push(id);
      await ctx.storage.set("brush.favs", st.favs);
      renderList();
    }

    function applyPreset(p) {
      st.preset = p;
      st.size = Math.round(8 + p.flow * 0.9);
      st.hardness = p.hardness;
      st.flow = p.flow;
      st.spacing = p.spacing;
      st.scatter = p.scatter;
      st.sizeJitter = p.sizeJitter;
      st.angleJitter = p.angleJitter;
      st.tip = p.tip;
      renderControls();
      renderList();
      draw();
      UI.toast("طُبّقت الفرشاة: " + p.name, "ok", 1500);
    }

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
      var step = Math.max(0.5, st.size * st.spacing);
      var travelled = 0;
      for (var i = 1; i < path.length; i++) {
        var x0 = path[i - 1][0], y0 = path[i - 1][1], x1 = path[i][0], y1 = path[i][1];
        var dx = x1 - x0, dy = y1 - y0;
        var seg = Math.sqrt(dx * dx + dy * dy) || 0.0001;
        var t = 0;
        while (t < seg) {
          var f = t / seg;
          var jitterSize = 1 - (st.sizeJitter / 100) * rnd();
          var jitterAngle = (st.angleJitter / 100) * Math.PI * rnd();
          var sx = (rnd() - 0.5) * st.scatter;
          var sy = (rnd() - 0.5) * st.scatter;
          stamp(b, x0 + dx * f + sx, y0 + dy * f + sy, (st.size / 2) * jitterSize, st.flow / 100, jitterAngle);
          t += step; travelled += step;
        }
      }
      return travelled;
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
      D.el("div", { class: "insp__row" }, [D.el("span", { text: "المكتبة" }), D.el("strong", { text: LIB.count + " فرشاة" })]),
      D.el("div", { class: "insp__row" }, [D.el("span", { text: "الحالية" }), D.el("strong", { text: st.preset ? st.preset.name : "مخصّصة" })]),
      D.el("div", { class: "insp__row" }, [D.el("span", { text: "المفضلة" }), D.el("strong", { text: String(st.favs.length) })]),
      D.el("p", { class: "insp__note", text: "ملفات .ABR غير قابلة للكتابة عبر واجهة UXP، لذلك تُصدَّر الفرشاة كصورة وقناع جاهزين للاستخدام." })
    ]));

    (async function boot() {
      st.favs = (await ctx.storage.get("brush.favs", [])) || [];
      renderControls();
      renderList();
      draw();
      A.icons.paint(wrap);
    })();
  }

  A.modules.register({ id: "brush", ar: "استوديو الفرش", icon: "brush", group: "create", mount: mount });
})();
