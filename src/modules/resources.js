/* ARTISAN — Resource Desk: curated external directory plus the user's own links. */
(function () {
  "use strict";
  var A = window.ARTISAN, D = A.dom, C = A.controls, UI = A.ui;

  var CATS = [
    { id: "all", ar: "الكل" }, { id: "mockups", ar: "موك أب" }, { id: "inspiration", ar: "إلهام" },
    { id: "color", ar: "لون" }, { id: "grid", ar: "شبكات" }, { id: "mine", ar: "مواردي" }
  ];

  function mount(root, ctx) {
    var builtin = (A.data && A.data.resources && A.data.resources.items) || [];
    var st = { cat: "all", query: "", items: [], mine: [], recent: [] };
    var wrap = D.el("div", { class: "page page--resources" });
    var listHost = D.el("div", { class: "res-list" });

    wrap.appendChild(D.el("header", { class: "page__head" }, [
      D.el("div", {}, [D.el("h1", { class: "page__title", text: "مكتب الموارد" }),
        D.el("p", { class: "page__sub", text: "دليل مواقع مختار + مواردك الخاصة، بحث ووسوم ومفضلة" })]),
      D.el("div", { class: "page__actions" }, [
        C.button({ label: "إضافة رابط", icon: "plus", onClick: addMine }),
        C.button({ label: "تصدير", icon: "download", onClick: exportAll }),
        C.button({ label: "استيراد", icon: "upload", onClick: importAll })
      ])
    ]));

    wrap.appendChild(D.el("div", { class: "toolbar" }, [
      C.chips({ items: CATS.map(function (c) { return { label: c.ar, value: c.id, active: c.id === st.cat }; }),
        single: true, onChange: function (v) { st.cat = v; render(); } }),
      C.text({ placeholder: "ابحث بالاسم أو الوسم…", onInput: function (v) { st.query = v; render(); } })
    ]));
    wrap.appendChild(D.el("p", { class: "insp__note", text: "كل رابط خارجي يُفتح بضغطة منك ويحتاج إنترنت. راجع ترخيص كل أصل عند منشئه قبل الاستخدام التجاري؛ ARTISAN لا ينزّل أو يعيد توزيع أي أصل." }));
    wrap.appendChild(listHost);
    root.appendChild(wrap);

    function allItems() { return builtin.concat(st.mine); }

    function openUrl(url, name) {
      var ok = ctx.openExternal(url);
      if (ok) {
        st.recent.unshift({ url: url, name: name, at: Date.now() });
        st.recent = st.recent.slice(0, 8);
        ctx.storage.set("resources.recent", st.recent);
        UI.toast("فتح في المتصفح: " + name, "ok", 1800);
      } else UI.toast("تعذّر فتح الرابط: " + url, "warn", 4000);
    }

    function render() {
      D.clear(listHost);
      var q = st.query.toLowerCase();
      var items = allItems().filter(function (it) {
        if (st.cat === "mine" && it.source !== "mine") return false;
        if (st.cat !== "all" && st.cat !== "mine" && it.category !== st.cat) return false;
        if (!q) return true;
        return (it.name + " " + it.desc + " " + (it.tags || []).join(" ")).toLowerCase().indexOf(q) >= 0;
      });
      if (!items.length) { listHost.appendChild(UI.empty("لا نتائج", "جرّب فئة أخرى أو أضف رابطك", "search")); return; }
      items.forEach(function (it) {
        var card = D.el("article", { class: "res" + (it.favorite ? " is-fav" : "") });
        card.appendChild(D.el("div", { class: "res__head" }, [
          D.el("strong", { class: "res__name", text: it.name }),
          UI.badge(it.access || "—", it.access === "مجاني" ? "ok" : "neutral"),
          it.source === "mine" ? UI.badge("خاص", "neutral") : null
        ]));
        card.appendChild(D.el("p", { class: "res__desc", text: it.desc || "" }));
        card.appendChild(D.el("div", { class: "res__meta" }, [
          D.el("span", { class: "res__tag", text: it.kind || it.category }),
          it.files && it.files !== "—" ? D.el("span", { class: "res__tag", text: it.files }) : null,
          D.el("span", { class: "res__tag", text: "مراجعة: " + (it.reviewed || "—") })
        ]));
        var actions = D.el("div", { class: "res__actions" }, [
          C.button({ label: "فتح", icon: "arrowLeft", onClick: function () { openUrl(it.url, it.name); } }),
          C.button({ label: "", icon: "star", variant: "ghost", onClick: function () { toggleFav(it); render(); } }),
          C.button({ label: "ملاحظة", icon: "type", variant: "ghost", onClick: function () { note(it); } }),
          it.source === "mine" ? C.button({ label: "", icon: "trash", variant: "ghost", onClick: function () { removeMine(it); } }) : null
        ]);
        card.appendChild(actions);
        if (it.notes) card.appendChild(D.el("p", { class: "res__note", text: "ملاحظة: " + it.notes }));
        listHost.appendChild(card);
      });
    }

    async function toggleFav(it) {
      it.favorite = !it.favorite;
      await ctx.storage.set("resources.fav", allItems().filter(function (x) { return x.favorite; }).map(function (x) { return x.id; }));
    }

    async function note(it) {
      var box = D.el("textarea", { class: "input input--area", rows: 3, dir: "auto" });
      box.value = it.notes || "";
      var res = await UI.modal({ title: "ملاحظة على " + it.name, body: box,
        actions: [{ label: "إلغاء", value: null, variant: "ghost" }, { label: "حفظ", value: "save", variant: "primary" }] });
      if (res !== "save") return;
      it.notes = box.value;
      await saveMine();
      render();
    }

    async function addMine() {
      var name = C.text({ label: "الاسم", placeholder: "موقع أو أداة" });
      var url = C.text({ label: "الرابط", placeholder: "https://" });
      var desc = C.text({ label: "وصف قصير", placeholder: "لماذا تحتفظ به؟" });
      var cat = C.select({ label: "الفئة", value: "inspiration", options: CATS.slice(1).map(function (c) { return { value: c.id, label: c.ar }; }) });
      var res = await UI.modal({ title: "إضافة رابط", body: D.el("div", { class: "modal__grid" }, [name, url, desc, cat]),
        actions: [{ label: "إلغاء", value: null, variant: "ghost" }, { label: "أضف", value: "add", variant: "primary" }] });
      if (res !== "add") return;
      var u = url.getValue().trim();
      if (!/^https?:\/\//.test(u)) { UI.toast("الرابط يجب أن يبدأ بـ http أو https", "warn"); return; }
      st.mine.push({ id: A.util.uid("res"), source: "mine", name: name.getValue() || u, url: u,
        desc: desc.getValue(), category: cat.getValue(), kind: "خاص", access: "—", files: "—",
        reviewed: new Date().toISOString().slice(0, 10), tags: [], favorite: false, notes: "" });
      await saveMine();
      st.cat = "mine";
      render();
      UI.toast("تمت إضافة الرابط", "ok");
    }

    async function removeMine(it) {
      var ok = await UI.confirm("حذف «" + it.name + "» من مواردك؟");
      if (!ok) return;
      st.mine = st.mine.filter(function (x) { return x.id !== it.id; });
      await saveMine();
      render();
    }

    async function saveMine() { await ctx.storage.set("resources.mine", st.mine); }

    async function exportAll() {
      var payload = { format: "artisan-resources-export", version: 1, mine: st.mine,
        favorites: allItems().filter(function (x) { return x.favorite; }).map(function (x) { return x.id; }) };
      var r = await A.files.saveJson("artisan-resources.json", payload);
      UI.toast(r.ok ? "تم تصدير مواردك" : "تعذّر التصدير", r.ok ? "ok" : "error");
    }

    async function importAll() {
      var file = await A.files.pickFile("json");
      if (!file) return;
      try {
        var obj = JSON.parse(file.data);
        if (!obj || !Array.isArray(obj.mine)) throw new Error("الملف لا يحتوي موارد");
        var ids = {};
        st.mine.forEach(function (m) { ids[m.url] = 1; });
        var added = 0;
        obj.mine.forEach(function (m) { if (m && m.url && !ids[m.url]) { m.id = A.util.uid("res"); m.source = "mine"; st.mine.push(m); added++; } });
        (obj.favorites || []).forEach(function (id) {
          allItems().forEach(function (it) { if (it.id === id) it.favorite = true; });
        });
        await saveMine();
        render();
        UI.toast("أُضيف " + added + " رابطًا", "ok");
      } catch (e) { UI.toast("ملف غير صالح: " + e.message, "error"); }
    }

    (async function boot() {
      st.mine = (await ctx.storage.get("resources.mine", [])) || [];
      st.recent = (await ctx.storage.get("resources.recent", [])) || [];
      var favs = (await ctx.storage.get("resources.fav", [])) || [];
      allItems().forEach(function (it) { if (favs.indexOf(it.id) >= 0) it.favorite = true; });
      render();
    })();

    ctx.inspector(D.el("div", { class: "insp" }, [
      D.el("h4", { class: "insp__title", text: "المكتب" }),
      D.el("div", { class: "insp__row" }, [D.el("span", { text: "مواقع مضافة" }), D.el("strong", { text: String(builtin.length) })]),
      D.el("div", { class: "insp__row" }, [D.el("span", { text: "مواردك" }), D.el("strong", { text: String(st.mine.length) })]),
      D.el("p", { class: "insp__text", text: "الدليل محلي بالكامل. الإضافة لا تفتح أي موقع تلقائيًا ولا تجلب بيانات من الشبكة." })
    ]));
    A.icons.paint(wrap);
  }

  A.modules.register({ id: "resources", ar: "مكتب الموارد", icon: "folder", group: "create", mount: mount });
})();
