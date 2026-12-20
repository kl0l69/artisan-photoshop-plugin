/* ARTISAN — mockup and product studio. Frames are built from geometry, the
   artwork is placed inside the frame with correct perspective and shadow. */
(function () {
  "use strict";
  var A = window.ARTISAN, D = A.dom, C = A.controls, UI = A.ui;

  var DEVICES = [
    { id: "phone", ar: "هاتف", w: 420, h: 860, radius: 46 },
    { id: "tablet", ar: "تابلت", w: 620, h: 820, radius: 26 },
    { id: "laptop", ar: "لابتوب", w: 900, h: 580, radius: 14 },
    { id: "card", ar: "بطاقة", w: 640, h: 380, radius: 18 },
    { id: "poster", ar: "بوستر", w: 560, h: 760, radius: 4 },
    { id: "box", ar: "علبة", w: 560, h: 560, radius: 8 }
  ];

  function mount(root, ctx) {
    var st = { device: "phone", scene: "studio", shadow: 60, perspective: 18, artwork: null };
    var preview = D.el("div", { class: "preview" });
    var wrap = D.el("div", { class: "page page--mock" });

    wrap.appendChild(D.el("header", { class: "page__head" }, [
      D.el("div", {}, [D.el("h1", { class: "page__title", text: "الموك أب" }),
        D.el("p", { class: "page__sub", text: "أجهزة ومطبوعات ومشاهد استوديو تُبنى محليًا مع ظل وتحويل" })]),
      D.el("div", { class: "page__actions" }, [
        C.button({ label: "تحميل تصميم", icon: "upload", onClick: pick }),
        C.button({ label: "تصدير PNG", icon: "download", onClick: exportPng }),
        C.button({ label: "تطبيق", icon: "plus", variant: "primary", onClick: apply })
      ])
    ]));

    var controls = D.el("div", { class: "panel" }, [
      D.el("h4", { class: "panel__title", text: "الإعداد" }),
      C.select({ label: "الجهاز/المقاس", value: st.device, options: DEVICES.map(function (d) { return { value: d.id, label: d.ar + " — " + d.w + "×" + d.h }; }),
        onChange: function (v) { st.device = v; draw(); } }),
      C.segmented({ label: "الخلفية", value: "studio", options: [
        { label: "استوديو", value: "studio" }, { label: "داكن", value: "dark" }, { label: "ورقي", value: "paper" }],
        onChange: function (v) { st.scene = v; draw(); } }),
      C.slider({ label: "الظل", min: 0, max: 100, value: st.shadow, onInput: function (v) { st.shadow = v; draw(); } }),
      C.slider({ label: "المنظور", min: 0, max: 60, value: st.perspective, onInput: function (v) { st.perspective = v; draw(); } })
    ]);

    wrap.appendChild(D.el("div", { class: "cols" }, [controls, D.el("div", { class: "panel" }, [
      D.el("h4", { class: "panel__title", text: "معاينة" }), preview
    ])]));
    root.appendChild(wrap);

    function device() {
      for (var i = 0; i < DEVICES.length; i++) if (DEVICES[i].id === st.device) return DEVICES[i];
      return DEVICES[0];
    }

    function artworkBuffer(w, h) {
      if (st.artwork) return A.exporter.resize(st.artwork, w, h, "cover");
      var b = A.raster.buffer(w, h);
      A.raster.linearGradient(b, 0, 0, w, h, [[0, 92, 140, 255, 1], [0.55, 150, 90, 240, 1], [1, 255, 170, 120, 1]]);
      A.raster.fillCircle(b, w * 0.3, h * 0.3, Math.min(w, h) * 0.16, 255, 255, 255, 0.35);
      A.raster.fillRect(b, w * 0.1, h * 0.72, w * 0.8, h * 0.1, 255, 255, 255, 0.22);
      return b;
    }

    function render() {
      var dev = device();
      var padX = 90, padY = 90;
      var sheet = A.raster.buffer(dev.w + padX * 2, dev.h + padY * 2 + 60);
      if (st.scene === "dark") A.raster.linearGradient(sheet, 0, 0, 0, sheet.h, [[0, 26, 28, 34, 1], [1, 12, 13, 16, 1]]);
      else if (st.scene === "paper") {
        var paper = A.textures.generate({ type: "paper", size: Math.max(sheet.w, sheet.h), intensity: 45, scale: 1.4, seed: 4, color: "#000000" });
        A.raster.clear(sheet, 238, 233, 222, 255);
        A.raster.draw(sheet, paper, 0, 0, 0.5);
      } else A.raster.linearGradient(sheet, 0, 0, 0, sheet.h, [[0, 226, 230, 238, 1], [1, 198, 204, 214, 1]]);

      var frame = A.raster.buffer(dev.w, dev.h);
      A.raster.fillPolygon(frame, A.svg.parsePath(A.svg.roundedRect(0, 0, dev.w, dev.h, dev.radius)),
        st.scene === "dark" ? 32 : 18, st.scene === "dark" ? 34 : 20, st.scene === "dark" ? 40 : 24, 1);
      /* screen area inset */
      var inset = Math.round(dev.w * 0.045);
      var innerW = dev.w - inset * 2, innerH = dev.h - inset * 2 - (st.device === "phone" ? Math.round(dev.h * 0.09) : 0);
      var art = artworkBuffer(innerW, innerH);
      var inner = A.raster.buffer(innerW, innerH);
      A.raster.fillPolygon(inner, A.svg.parsePath(A.svg.roundedRect(0, 0, innerW, innerH, Math.max(6, dev.radius - inset / 2))),
        0, 0, 0, 1);
      /* clip artwork by the rounded rect mask */
      for (var y = 0; y < innerH; y++) for (var x = 0; x < innerW; x++) {
        var ii = A.raster.idx(inner, x, y);
        if (inner.data[ii + 3] < 8) continue;
        var ai = A.raster.idx(art, x, y);
        inner.data[ii] = art.data[ai];
        inner.data[ii + 1] = art.data[ai + 1];
        inner.data[ii] = art.data[ai];
        inner.data[ii + 2] = art.data[ai + 2];
        inner.data[ii + 3] = art.data[ai + 3];
      }
      A.raster.draw(frame, inner, inset, inset, 1);

      /* shadow + perspective: skew the frame slightly and drop a soft shadow */
      var shadowed = A.shadows.dropShadow(frame, { angle: 90, distance: 26, blur: 40, opacity: st.shadow, color: "#0b0d12" });
      var placed = A.raster.buffer(sheet.w, sheet.h);
      var skew = st.perspective / 100;
      var rows = shadowed.h;
      for (var yy = 0; yy < rows; yy++) {
        var shift = Math.round((yy / rows - 0.5) * shadowed.w * skew);
        for (var xx = 0; xx < shadowed.w; xx++) {
          var si = A.raster.idx(shadowed, xx, yy);
          if (shadowed.data[si + 3] === 0) continue;
          A.raster.blend(placed, padX + xx + shift, padY + yy, shadowed.data[si], shadowed.data[si + 1], shadowed.data[si + 2], shadowed.data[si + 3] / 255);
        }
      }
      A.raster.draw(sheet, placed, 0, 0, 1);
      return sheet;
    }

    function draw() {
      var b = render();
      D.clear(preview);
      preview.appendChild(UI.canvasView(b, { cssWidth: "100%" }));
    }

    async function pick() {
      var file = await A.files.pickFile("image");
      if (!file) return;
      var im = new Image();
      await new Promise(function (res) { im.onload = res; im.onerror = res; im.src = file.data; });
      var c = document.createElement("canvas");
      c.width = im.width; c.height = im.height;
      c.getContext("2d").drawImage(im, 0, 0);
      var data = c.getContext("2d").getImageData(0, 0, c.width, c.height);
      st.artwork = { w: c.width, h: c.height, data: data.data };
      draw();
      UI.toast("تم تحميل التصميم داخل الموك أب", "ok");
    }

    function apply() {
      if (!ctx.ps.hasDocument()) ctx.ps.createDocument({ width: 1400, height: 1200 });
      var b = render();
      ctx.ps.createPixelLayer(b, { name: "موك أب: " + st.device });
      ctx.recent({ title: "موك أب " + st.device, kind: "الموك أب" });
      UI.toast("تم إدراج الموك أب كطبقة", "ok");
    }

    async function exportPng() {
      var b = render();
      var r = await A.files.saveBinary("artisan-mockup-" + st.device + ".png", A.png.encode(b.data, b.w, b.h), "image/png");
      UI.toast(r.ok ? "تم التصدير" : "تعذّر التصدير", r.ok ? "ok" : "error");
    }

    ctx.inspector(D.el("div", { class: "insp" }, [
      D.el("h4", { class: "insp__title", text: "الموك أب" }),
      D.el("div", { class: "insp__row" }, [D.el("span", { text: "الجهاز" }), D.el("strong", { text: st.device })]),
      D.el("p", { class: "insp__text", text: "الإطار يُرسم هندسيًا بنصف قطر مطابق للجهاز، والتصميم يُقصّ داخل الشاشة ثم يُمال بمنظور خفيف." })
    ]));

    draw();
    A.icons.paint(wrap);
  }

  A.modules.register({ id: "mockups", ar: "الموك أب", icon: "device", group: "deliver", mount: mount });
})();
