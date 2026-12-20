/* ARTISAN — Trend & Theme Engine: 12 directions applied live, plus a derived direction. */
(function () {
  "use strict";
  var A = window.ARTISAN, D = A.dom, C = A.controls, UI = A.ui;
  var TYPE_LABEL = { serif: "سيريف", sans: "سنس", arabic: "عربي" };
  var DENSITY = { airy: "فسيح", normal: "متوسط", tight: "مضغوط" };

  function mount(root, ctx) {
    var presets = (A.data && A.data.themePresets && A.data.themePresets.all()) || [];
    var st = { filter: "all", current: null, derived: null };
    var gridHost = D.el("div", { class: "themes" });
    var wrap = D.el("div", { class: "page page--themes" });

    wrap.appendChild(D.el("header", { class: "page__head" }, [
      D.el("div", {}, [D.el("h1", { class: "page__title", text: "محرّك الاتجاهات والثيمات" }),
        D.el("p", { class: "page__sub", text: presets.length + " اتجاهًا جاهزًا يطبّق الثيم واللون والخط والكثافة على الواجهة" })]),
      D.el("div", { class: "page__actions" }, [
        C.button({ label: "اتجاه مشتق", icon: "wand", onClick: derive }),
        C.button({ label: "تصدير الاتجاهات", icon: "download", onClick: exportThemes })
      ])
    ]));
    wrap.appendChild(D.el("div", { class: "toolbar" }, [
      C.chips({ items: [{ label: "الكل", value: "all" }, { label: "فاتح", value: "light" }, { label: "داكن", value: "dark" }],
        single: true, onChange: function (v) { st.filter = v; render(); } })
    ]));
    wrap.appendChild(D.el("p", { class: "insp__note", text: "اختيار اتجاه يغيّر الثيم واللون فقط؛ لا يمس بياناتك ولا إعدادات الملف. يمكنك الرجوع من الإعدادات في أي وقت." }));
    wrap.appendChild(gridHost);
    root.appendChild(wrap);

    function apply(t) {
      try {
        if (t.theme && ctx.setTheme) ctx.setTheme(t.theme);
        if (t.accent && ctx.setAccent) ctx.setAccent(t.accent);
        st.current = t.id;
        document.body.setAttribute("data-theme-preset", t.id);
        render();
        UI.toast("طُبّق الاتجاه: " + t.ar, "ok");
      } catch (e) { UI.toast("تعذّر تطبيق الاتجاه: " + e.message, "error"); }
    }

    function card(t) {
      var el = D.el("article", { class: "theme" + (st.current === t.id ? " is-active" : "") });
      el.appendChild(D.el("div", { class: "theme__head" }, [
        D.el("span", { class: "theme__swatch", style: "background:" + t.accent }),
        D.el("div", { class: "theme__titles" }, [D.el("strong", { text: t.ar }), D.el("span", { class: "theme__en", text: t.en })])
      ]));
      el.appendChild(D.el("p", { class: "theme__why", text: t.why }));
      el.appendChild(D.el("div", { class: "theme__tags" }, [
        D.el("span", { class: "res__tag", text: t.theme === "dark" ? "داكن" : "فاتح" }),
        D.el("span", { class: "res__tag", text: "خط " + (TYPE_LABEL[t.type.display] || t.type.display) }),
        D.el("span", { class: "res__tag", text: DENSITY[t.density] || t.density }),
        D.el("span", { class: "res__tag", text: "استدارة " + t.radius + "px" })
      ]));
      el.appendChild(D.el("p", { class: "theme__uses", text: "يصلح لـ: " + (t.uses || []).join(" · ") }));
      el.appendChild(D.el("div", { class: "theme__acts" }, [
        C.button({ label: "تطبيق", icon: "check", variant: "primary", onClick: function () { apply(t); } }),
        C.button({ label: "نسخ المواصفات", icon: "copy", variant: "ghost", onClick: function () { copySpec(t); } })
      ]));
      return el;
    }

    async function copySpec(t) {
      try {
        await navigator.clipboard.writeText(JSON.stringify({ theme: t.theme, accent: t.accent, radius: t.radius, density: t.density, type: t.type }, null, 2));
        UI.toast("نُسخت مواصفات «" + t.ar + "»", "ok");
      } catch (e) { UI.toast("تعذّر النسخ", "warn"); }
    }

    function render() {
      D.clear(gridHost);
      var list = presets.filter(function (t) { return st.filter === "all" || t.theme === st.filter; });
      if (st.derived) list = [st.derived].concat(list);
      list.forEach(function (t) { gridHost.appendChild(card(t)); });
      A.icons.paint(gridHost);
    }

    async function derive() {
      var seed = C.text({ label: "لون البداية", placeholder: "#2F6F6B" });
      var mood = C.select({ label: "الإحساس", value: "calm", options: [
        { value: "calm", label: "هادئ" }, { value: "bold", label: "جسور" }, { value: "warm", label: "دافئ" }, { value: "cold", label: "بارد" }] });
      var res = await UI.modal({ title: "اتجاه مشتق", body: D.el("div", { class: "modal__grid" }, [seed, mood]),
        actions: [{ label: "إلغاء", value: null, variant: "ghost" }, { label: "اشتق", value: "go", variant: "primary" }] });
      if (res !== "go") return;
      var hex = (seed.getValue() || "#2F6F6B").trim();
      if (!/^#[0-9a-f]{6}$/i.test(hex)) { UI.toast("لون غير صالح", "warn"); return; }
      var p = A.harmony.build({ base: hex, mode: "analogous", mood: mood.getValue(), count: 5 });
      var lum = A.harmony.luminance(hex);
      st.derived = { id: "derived-" + hex.replace("#", ""), ar: "اتجاه مشتق", en: "Derived " + hex.toUpperCase(),
        theme: lum > 0.5 ? "dark" : "light", accent: p[1] || hex, type: { display: "sans", body: "sans" }, radius: 10,
        density: "normal", why: "مشتق من " + hex.toUpperCase() + " بمزاج " + mood.getValue() + "، والثيم يتبع سطوع اللون.",
        uses: ["تجربة سريعة", "هوية مؤقتة"], derived: true, palette: p };
      render();
      UI.toast("اتُشتق اتجاه جديد", "ok");
    }

    async function exportThemes() {
      var payload = { format: "artisan-themes-export", version: 1, presets: presets, derived: st.derived, at: new Date().toISOString() };
      var r = await A.files.saveJson("artisan-themes.json", payload);
      UI.toast(r.ok ? "تم تصدير الاتجاهات" : "تعذّر التصدير", r.ok ? "ok" : "error");
    }

    render();
    ctx.inspector(D.el("div", { class: "insp" }, [
      D.el("h4", { class: "insp__title", text: "الاتجاهات" }),
      D.el("div", { class: "insp__row" }, [D.el("span", { text: "جاهزة" }), D.el("strong", { text: String(presets.length) })]),
      D.el("div", { class: "insp__row" }, [D.el("span", { text: "المطبّق" }), D.el("strong", { text: st.current || "الافتراضي" })]),
      D.el("p", { class: "insp__text", text: "كل اتجاه يغيّر المظهر فقط، ونِسَب تباينه محسوبة لا مُقدَّرة." })
    ]));
  }

  A.modules.register({ id: "themes", ar: "الاتجاهات", icon: "sparkles", group: "create", mount: mount });
})();
