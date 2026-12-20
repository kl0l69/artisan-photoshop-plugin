/* ARTISAN — creative asset library: generate, tag, favourite, import, insert. */
(function () {
  "use strict";
  var A = window.ARTISAN, D = A.dom, C = A.controls, UI = A.ui;

  var KINDS = [
    { id: "cloud", ar: "سحاب" }, { id: "star", ar: "نجوم" }, { id: "line", ar: "خطوط" },
    { id: "shape", ar: "أشكال" }, { id: "illustration", ar: "رسوم" }
  ];

  function mount(root, ctx) {
    var state = { kind: "cloud", seed: 7, query: "", tag: null, items: [] };
    var wrap = D.el("div", { class: "page page--assets" });

    wrap.appendChild(D.el("header", { class: "page__head" }, [
      D.el("div", {}, [D.el("h1", { class: "page__title", text: "مكتبة الأصول" }),
        D.el("p", { class: "page__sub", text: "أصول تُولَّد محليًا وتُحفظ في مساحة الإضافة" })]),
      D.el("div", { class: "page__actions" }, [
        C.button({ label: "استيراد", icon: "upload", onClick: importAsset }),
        C.button({ label: "توليد", icon: "spark", variant: "primary", onClick: generate })
      ])
    ]));

    var toolbar = D.el("div", { class: "toolbar" }, [
      C.chips({ items: KINDS.map(function (k) { return { label: k.ar, value: k.id, active: k.id === state.kind }; }),
        single: true, onChange: function (v) { state.kind = v; generate(); } }),
      C.text({ placeholder: "بحث بالاسم أو الوسم…", onInput: function (v) { state.query = v; render(); } })
    ]);
    wrap.appendChild(toolbar);

    var gridHost = D.el("div", { class: "asset-grid" });
    wrap.appendChild(gridHost);
    root.appendChild(wrap);

    function makeBuffer(kind, seed) {
      var W = 512, H = 512, b = A.raster.buffer(W, H);
      var rnd = A.util.rng(seed);
      if (kind === "cloud") {
        var tex = A.textures.generate({ type: "clouds", size: W, intensity: 85, scale: 2.4, seed: seed, color: "#ffffff" });
        return tex;
      }
      if (kind === "star") {
        for (var i = 0; i < 260; i++) {
          var x = rnd() * W, y = rnd() * H, r = rnd() * 1.8 + 0.4;
          A.raster.fillCircle(b, x, y, r, 255, 255, 255, 0.35 + rnd() * 0.65);
        }
        return b;
      }
      if (kind === "line") {
        for (var l = 0; l < 18; l++) {
          var y0 = 40 + l * 24 + rnd() * 8;
          A.raster.strokeLine(b, 30, y0, W - 30, y0 + (rnd() - 0.5) * 20, 1 + rnd() * 2.5, 255, 255, 255, 0.5 + rnd() * 0.4);
        }
        return b;
      }
      if (kind === "shape") {
        var path = A.svg.blob(W / 2, H / 2, 170, 4, seed, 0.3);
        A.raster.fillPolygon(b, A.svg.parsePath(path), 255, 255, 255, 1);
        return b;
      }
      var p2 = A.svg.burst(W / 2, H / 2, 190, 12, 0.35, seed);
      A.raster.fillPolygon(b, A.svg.parsePath(p2), 255, 255, 255, 1);
      return b;
    }

    function generate() {
      var buf = makeBuffer(state.kind, state.seed++);
      var item = { id: A.util.uid("asset"), name: state.kind + "-" + state.seed, kind: state.kind,
        tags: [state.kind], fav: false, at: Date.now(), w: buf.w, h: buf.h,
        png: A.files.bytesToBase64(A.png.encode(buf.data, buf.w, buf.h)) };
      state.items.unshift(item);
      if (state.items.length > 24) state.items.length = 24;
      save();
      render();
      ctx.recent({ title: "أصل جديد: " + item.name, kind: "مكتبة الأصول" });
      UI.toast("تم توليد أصل جديد", "ok");
    }

    async function save() {
      await ctx.storage.set("assets", state.items.map(function (i) {
        return { id: i.id, name: i.name, kind: i.kind, tags: i.tags, fav: i.fav, at: i.at, w: i.w, h: i.h, png: i.png };
      }));
    }

    async function load() {
      var saved = await ctx.storage.get("assets", []);
      state.items = saved || [];
      render();
    }

    function render() {
      D.clear(gridHost);
      var items = state.items.filter(function (i) {
        if (state.query && (i.name + " " + (i.tags || []).join(" ")).indexOf(state.query) < 0) return false;
        return true;
      });
      if (!items.length) {
        gridHost.appendChild(UI.empty("المكتبة فارغة", "اضغط «توليد» لتوليد أول أصل", "folder"));
        return;
      }
      items.forEach(function (item) {
        var card = D.el("article", { class: "asset" });
        var img = D.el("img", { class: "asset__img", alt: item.name, src: "data:image/png;base64," + item.png });
        card.appendChild(D.el("div", { class: "asset__thumb" }, [img]));
        card.appendChild(D.el("div", { class: "asset__meta" }, [
          D.el("strong", { class: "asset__name", text: item.name }),
          D.el("span", { class: "asset__dims", text: item.w + "×" + item.h })
        ]));
        var acts = D.el("div", { class: "asset__actions" }, [
          C.button({ label: "إدراج", icon: "plus", variant: "ghost", onClick: function () { insert(item); } }),
          C.button({ label: "PNG", icon: "download", variant: "ghost", onClick: function () { download(item); } }),
          C.button({ label: "", icon: item.fav ? "star" : "star", variant: "ghost", onClick: function () {
            item.fav = !item.fav; card.classList.toggle("is-fav", item.fav); save();
          } })
        ]);
        card.appendChild(acts);
        if (item.fav) card.classList.add("is-fav");
        gridHost.appendChild(card);
      });
    }

    function insert(item) {
      var buf = decode(item);
      if (!ctx.ps.hasDocument()) ctx.ps.createDocument({ width: Math.max(buf.w, 1200), height: Math.max(buf.h, 900) });
      ctx.ps.createPixelLayer(buf, { name: item.name });
      UI.toast("تم إدراج الأصل في المستند", "ok");
    }

    function decode(item) {
      var bytes = A.files.base64ToBytes(item.png);
      var img = ctx.decodePng ? ctx.decodePng(bytes) : null;
      if (img) return img;
      /* fallback: draw into a canvas and read the pixels back */
      var c = document.createElement("canvas");
      c.width = item.w; c.height = item.h;
      var g = c.getContext("2d");
      var blobUrl = URL.createObjectURL(new Blob([bytes], { type: "image/png" }));
      var im = new Image();
      im.src = blobUrl;
      g.drawImage(im, 0, 0);
      var data = g.getImageData(0, 0, item.w, item.h);
      URL.revokeObjectURL(blobUrl);
      return { w: item.w, h: item.h, data: data.data };
    }

    async function download(item) {
      var bytes = A.files.base64ToBytes(item.png);
      var r = await A.files.saveBinary(item.name + ".png", bytes, "image/png");
      UI.toast(r.ok ? "تم حفظ " + item.name + ".png" : "تعذّر الحفظ", r.ok ? "ok" : "error");
    }

    async function importAsset() {
      var file = await A.files.pickFile("image");
      if (!file) return;
      var name = String(file.name || "import").replace(/\.[^.]+$/, "");
      var item = { id: A.util.uid("asset"), name: name, kind: "import", tags: ["import"], fav: false,
        at: Date.now(), w: 512, h: 512, png: null };
      if (typeof file.data === "string" && file.data.indexOf("data:") === 0) {
        var b64 = file.data.split(",")[1];
        item.png = b64;
        var im = new Image();
        await new Promise(function (res) { im.onload = res; im.onerror = res; im.src = file.data; });
        item.w = im.width || 512; item.h = im.height || 512;
      }
      state.items.unshift(item);
      save(); render();
      UI.toast("تم استيراد " + file.name, "ok");
    }

    ctx.inspector(D.el("div", { class: "insp" }, [
      D.el("h4", { class: "insp__title", text: "المكتبة" }),
      D.el("p", { class: "insp__text", text: "الأصول تُخزَّن محليًا بصيغة PNG مع وسومها. لا يوجد تحميل من الإنترنت." }),
      D.el("div", { class: "insp__row" }, [D.el("span", { text: "عدد الأصول" }), D.el("strong", { text: String(state.items.length) })])
    ]));
    A.icons.paint(wrap);
    load();
  }

  A.modules.register({ id: "assets", ar: "مكتبة الأصول", icon: "folder", group: "create", mount: mount });
})();
