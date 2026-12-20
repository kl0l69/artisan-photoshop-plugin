/* ARTISAN — keyword library: 300 ready-to-copy search phrases in 15 categories. */
(function () {
  "use strict";
  var A = window.ARTISAN, D = A.dom, C = A.controls, UI = A.ui;

  var TARGETS = [
    { id: "behance", ar: "Behance", url: "https://www.behance.net/search/projects?search=" },
    { id: "pinterest", ar: "Pinterest", url: "https://www.pinterest.com/search/pins/?q=" },
    { id: "dribbble", ar: "Dribbble", url: "https://dribbble.com/search/" },
    { id: "google", ar: "Google Images", url: "https://www.google.com/search?tbm=isch&q=" },
    { id: "unsplash", ar: "Unsplash", url: "https://unsplash.com/s/photos/" }
  ];

  var MODIFIERS = ["minimal", "premium", "editorial", "3D", "vector", "PSD mockup", "print ready", "dark mode"];

  function mount(root, ctx) {
    var lib = (A.data && A.data.keywords) || { categories: [] };
    var st = { cat: lib.categories[0] ? lib.categories[0].id : null, query: "", target: "behance",
      favs: [], customs: [], copied: null };
    var listHost = D.el("div", { class: "kw-list" });
    var wrap = D.el("div", { class: "page page--keywords" });

    var total = lib.categories.reduce(function (n, c) { return n + c.phrases.length; }, 0);

    wrap.appendChild(D.el("header", { class: "page__head" }, [
      D.el("div", {}, [D.el("h1", { class: "page__title", text: "مكتبة الكلمات المفتاحية" }),
        D.el("p", { class: "page__sub", text: total + " عبارة بحث إنجليزية جاهزة في " + lib.categories.length + " مجالًا تصميميًا" })]),
      D.el("div", { class: "page__actions" }, [
        C.button({ label: "تصدير", icon: "download", onClick: exportAll }),
        C.button({ label: "عبارة خاصة", icon: "plus", onClick: addCustom })
      ])
    ]));

    var catBar = D.el("div", { class: "kw-cats" }, lib.categories.map(function (c) {
      var b = D.el("button", { class: "kw-cat" + (c.id === st.cat ? " is-active" : ""), type: "button" }, [
        D.el("span", { class: "kw-cat__num", text: String(c.num).padStart(2, "0") }),
        D.el("span", { class: "kw-cat__ar", text: c.ar }),
        D.el("span", { class: "kw-cat__count", text: String(c.phrases.length) })
      ]);
      b.addEventListener("click", function () {
        st.cat = c.id;
        D.qsa(".kw-cat", catBar).forEach(function (x) { x.classList.remove("is-active"); });
        b.classList.add("is-active");
        render();
      });
      return b;
    }));
    wrap.appendChild(catBar);

    wrap.appendChild(D.el("div", { class: "toolbar" }, [
      C.text({ placeholder: "ابحث في كل العبارات…", onInput: function (v) { st.query = v; render(); } }),
      C.select({ label: "وجهة البحث", value: st.target, options: TARGETS.map(function (t) { return { value: t.id, label: t.ar }; }),
        onChange: function (v) { st.target = v; } })
    ]));
    wrap.appendChild(D.el("div", { class: "kw-mods" }, [D.el("span", { class: "field__label", text: "إضافات سريعة:" })]
      .concat(MODIFIERS.map(function (m) {
        return C.button({ label: m, variant: "ghost", onClick: function () { copy(st.query ? st.query + " " + m : m); } });
      }))));
    wrap.appendChild(listHost);
    root.appendChild(wrap);

    function phrasePool() {
      var pool = [];
      lib.categories.forEach(function (c) {
        if (st.cat && st.cat !== "all" && c.id !== st.cat && !st.query) return;
        c.phrases.forEach(function (p) {
          pool.push({ id: p.id, text: p.text, cat: c.ar, catId: c.id, custom: false });
        });
      });
      st.customs.forEach(function (p) { pool.push({ id: p.id, text: p.text, cat: "خاصة", catId: "custom", custom: true }); });
      var q = st.query.toLowerCase();
      return q ? pool.filter(function (p) { return p.text.toLowerCase().indexOf(q) >= 0 || p.cat.toLowerCase().indexOf(q) >= 0; }) : pool;
    }

    async function copy(text) {
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) await navigator.clipboard.writeText(text);
        else {
          var ta = document.createElement("textarea");
          ta.value = text; document.body.appendChild(ta); ta.select();
          document.execCommand("copy"); ta.remove();
        }
        st.copied = text;
        UI.toast("تم النسخ: " + text, "ok", 1600);
        render();
      } catch (e) { UI.toast("تعذّر النسخ — انسخ النص يدويًا: " + text, "warn", 4000); }
    }

    function openSearch(text) {
      var t = TARGETS.filter(function (x) { return x.id === st.target; })[0] || TARGETS[0];
      ctx.openExternal(t.url + encodeURIComponent(text));
    }

    function render() {
      D.clear(listHost);
      var pool = phrasePool();
      D.el("span");
      listHost.appendChild(D.el("p", { class: "kw-count", text: pool.length + " عبارة" }));
      if (!pool.length) { listHost.appendChild(UI.empty("لا نتائج", "جرّب كلمة أخرى", "search")); return; }
      pool.forEach(function (p, i) {
        var row = D.el("div", { class: "kw" + (st.copied === p.text ? " is-copied" : "") + (st.favs.indexOf(p.id) >= 0 ? " is-fav" : "") }, [
          D.el("span", { class: "kw__num", text: String(i + 1).padStart(2, "0") }),
          D.el("span", { class: "kw__text", text: p.text }),
          D.el("span", { class: "kw__cat", text: p.cat }),
          D.el("div", { class: "kw__acts" }, [
            C.button({ label: "نسخ", icon: "save", variant: "ghost", onClick: function () { copy(p.text); } }),
            C.button({ label: "بحث", icon: "search", variant: "ghost", onClick: function () { openSearch(p.text); } }),
            C.button({ label: "", icon: "star", variant: "ghost", onClick: function () { toggleFav(p.id); } })
          ])
        ]);
        listHost.appendChild(row);
      });
      A.icons.paint(listHost);
    }

    async function toggleFav(id) {
      var i = st.favs.indexOf(id);
      if (i >= 0) st.favs.splice(i, 1); else st.favs.push(id);
      await ctx.storage.set("keywords.favs", st.favs);
      render();
    }

    async function addCustom() {
      var box = C.text({ label: "العبارة", placeholder: "مثال: minimal arabic poster design" });
      var res = await UI.modal({ title: "عبارة بحث خاصة", body: box,
        actions: [{ label: "إلغاء", value: null, variant: "ghost" }, { label: "أضف", value: "add", variant: "primary" }] });
      if (res !== "add" || !box.getValue().trim()) return;
      st.customs.push({ id: A.util.uid("kwc"), text: box.getValue().trim() });
      await ctx.storage.set("keywords.customs", st.customs);
      render();
    }

    async function exportAll() {
      var payload = { format: "artisan-keywords-export", version: 1, favorites: st.favs, customs: st.customs,
        categories: lib.categories };
      var r = await A.files.saveJson("artisan-keywords.json", payload);
      UI.toast(r.ok ? "تم تصدير المكتبة" : "تعذّر التصدير", r.ok ? "ok" : "error");
    }

    (async function boot() {
      st.favs = (await ctx.storage.get("keywords.favs", [])) || [];
      st.customs = (await ctx.storage.get("keywords.customs", [])) || [];
      render();
    })();

    ctx.inspector(D.el("div", { class: "insp" }, [
      D.el("h4", { class: "insp__title", text: "المكتبة" }),
      D.el("div", { class: "insp__row" }, [D.el("span", { text: "العبارات" }), D.el("strong", { text: String(total) })]),
      D.el("div", { class: "insp__row" }, [D.el("span", { text: "المجالات" }), D.el("strong", { text: String(lib.categories.length) })]),
      D.el("div", { class: "insp__row" }, [D.el("span", { text: "المفضلة" }), D.el("strong", { text: String(st.favs.length) })]),
      D.el("p", { class: "insp__text", text: "العبارات بالإنجليزية لأن منصات الأصول تفهرس بها. النسخ فوري، والبحث يفتح الموقع بضغطتك فقط." })
    ]));
    A.icons.paint(wrap);
  }

  A.modules.register({ id: "keywords", ar: "كلمات البحث", icon: "search", group: "create", mount: mount });
})();
