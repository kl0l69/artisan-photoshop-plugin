/* ARTISAN — settings, assets management, backup, and the live feature matrix. */
(function () {
  "use strict";
  var A = window.ARTISAN, D = A.dom, C = A.controls, UI = A.ui;

  function mount(root, ctx) {
    var st = { lang: A.i18n.getLocale(), theme: ctx.theme || "midnight", tab: "general", motion: true };
    try {
      var tabParam = new URLSearchParams(window.location.search || "").get("tab");
      if (tabParam) st.tab = tabParam;
    } catch (e) { /* no query string */ }
    function applyMotion() {
      document.documentElement.classList.toggle("no-motion", st.motion === false);
    }

    var body = D.el("div", { class: "settings__body" });
    var wrap = D.el("div", { class: "page page--settings" });

    wrap.appendChild(D.el("header", { class: "page__head" }, [
      D.el("div", {}, [D.el("h1", { class: "page__title", text: "الإعدادات" }),
        D.el("p", { class: "page__sub", text: "اللغة، المظهر، النسخ الاحتياطي، ومصفوفة الميزات الفعلية" })]),
      D.el("div", { class: "page__actions" }, [
        C.button({ label: "نسخة احتياطية", icon: "download", onClick: backup }),
        C.button({ label: "استعادة", icon: "upload", onClick: restore })
      ])
    ]));

    wrap.appendChild(D.el("div", { class: "tabs" }, ["general", "matrix", "compat", "about"].map(function (t) {
      var b = D.el("button", { class: "tabs__btn" + (t === st.tab ? " is-active" : ""), type: "button",
        text: t === "general" ? "عام" : t === "matrix" ? "مصفوفة الميزات" : t === "compat" ? "التوافق" : "عن الإضافة" });
      b.addEventListener("click", function () {
        st.tab = t;
        D.qsa(".tabs__btn", wrap).forEach(function (x) { x.classList.remove("is-active"); });
        b.classList.add("is-active");
        render();
      });
      return b;
    })));
    wrap.appendChild(body);
    root.appendChild(wrap);

    function render() {
      D.clear(body);
      if (st.tab === "general") {
        /* theme gallery: five surfaces, four accents, both applied instantly */
        var themeGrid = D.el("div", { class: "theme-grid" }, A.THEMES.map(function (t) {
          var card = D.el("button", { class: "theme-card" + (t.id === ctx.theme ? " is-active" : ""), type: "button" }, [
            D.el("span", { class: "theme-card__preview", style: {
              background: "linear-gradient(135deg," + t.swatch[0] + " 0 60%," + t.swatch[1] + " 60% 100%)" } }),
            D.el("span", { class: "theme-card__name", text: t.ar }),
            D.el("span", { class: "theme-card__family", text: t.family === "dark" ? "داكن" : "فاتح" })
          ]);
          card.addEventListener("click", function () {
            st.theme = t.id;
            ctx.setTheme(t.id);
            D.qsa(".theme-card", themeGrid).forEach(function (x) { x.classList.remove("is-active"); });
            card.classList.add("is-active");
          });
          return card;
        }));
        var accentRow = D.el("div", { class: "accent-row" }, A.ACCENTS.map(function (a) {
          var b = D.el("button", { class: "accent" + (a.id === ctx.accent ? " is-active" : ""), type: "button", title: a.ar }, [
            D.el("span", { class: "accent__dot", style: { background: a.id === "blue" ? "#5b8cff" : a.id === "violet" ? "#8f7bff" : a.id === "teal" ? "#2ec4b6" : "#f0a02a" } }),
            D.el("span", { class: "accent__name", text: a.ar })
          ]);
          b.addEventListener("click", function () {
            ctx.setAccent(a.id);
            D.qsa(".accent", accentRow).forEach(function (x) { x.classList.remove("is-active"); });
            b.classList.add("is-active");
          });
          return b;
        }));
        body.appendChild(UI.section("المظهر", [
          D.el("p", { class: "insp__text", text: "المظهر يغيّر رموز التصميم كلها، فتتبعه كل الوحدات فورًا دون إعادة تحميل." }),
          themeGrid,
          D.el("p", { class: "field__label", text: "لون التمييز" }),
          accentRow
        ]));
        body.appendChild(UI.section("اللغة والواجهة", [
          C.select({ label: "اللغة", value: st.lang, options: [{ value: "ar", label: "العربية" }, { value: "en", label: "English" }],
            onChange: function (v) { st.lang = v; A.i18n.setLocale(v); document.documentElement.dir = A.i18n.dir(); document.documentElement.lang = v; UI.toast("تم تغيير اللغة", "ok"); } }),
          C.toggle({ label: "حركات الواجهة", checked: st.motion !== false, onChange: function (v) {
            st.motion = v;
            applyMotion();
            A.storage.set("motion", v);
            UI.toast(v ? "حركات الواجهة مفعّلة" : "حركات الواجهة متوقفة", "ok", 1800);
          } })
        ]));
        body.appendChild(UI.section("البيانات", [
          D.el("p", { class: "insp__text", text: "كل ما تحفظه الإضافة يبقى على جهازك: الأصول، الإعدادات، سير العمل، وسجلات الفحص." }),
          D.el("div", { class: "row" }, [
            C.button({ label: "عرض السجلات", icon: "eye", onClick: showLogs }),
            C.button({ label: "مسح البيانات", icon: "trash", variant: "ghost", onClick: clearData })
          ])
        ]));
        body.appendChild(UI.section("النسخ الاحتياطي", [
          C.button({ label: "تصدير كل البيانات", icon: "download", onClick: backup }),
          C.button({ label: "استعادة من ملف", icon: "upload", onClick: restore })
        ]));
      } else if (st.tab === "matrix") {
        var counts = A.registry.counts();
        body.appendChild(UI.section("الحصيلة", [
          D.el("div", { class: "kpis" }, [
            UI.kpi("الإجمالي", A.registry.all().length),
            UI.kpi("منفّذ ومُختبر", counts.tested || 0),
            UI.kpi("منفّذ", counts.implemented || 0),
            UI.kpi("جزئي", counts.partial || 0),
            UI.kpi("ممنوع بواجهة فوتوشوب", counts.blocked || 0)
          ])
        ]));
        var table = D.el("table", { class: "matrix" }, [
          D.el("thead", {}, D.el("tr", {}, [
            D.el("th", { text: "الميزة" }), D.el("th", { text: "الحالة" }), D.el("th", { text: "طريقة الاختبار" })
          ]))
        ]);
        var tbody = D.el("tbody");
        A.registry.all().forEach(function (f) {
          tbody.appendChild(D.el("tr", {}, [
            D.el("td", {}, [D.el("strong", { text: f.ar }), D.el("span", { class: "matrix__id", text: f.id })]),
            D.el("td", {}, UI.badge(f.status === "tested" ? "مُختبر" : f.status === "implemented" ? "منفّذ" : f.status === "partial" ? "جزئي" : f.status === "blocked" ? "ممنوع" : "مخطط", f.status === "blocked" ? "warn" : f.status === "partial" ? "warn" : "ok")),
            D.el("td", { class: "matrix__test", text: f.test })
          ]));
        });
        table.appendChild(tbody);
        body.appendChild(UI.section("مصفوفة الميزات", table));
      } else if (st.tab === "compat") {
        var rep = A.capabilities.report();
        var counts = rep.counts;
        body.appendChild(UI.section("بيئة التشغيل", [
          D.el("div", { class: "kpis" }, [
            UI.kpi("المضيف", rep.host),
            UI.kpi("الإصدار", rep.version || "—"),
            UI.kpi("UXP", rep.uxp || "—"),
            UI.kpi("نطاق مُختبر", rep.verified ? "نعم" : "لا")
          ]),
          D.el("div", { class: "row" }, [
            C.button({ label: "تصدير تقرير التوافق", icon: "download", onClick: async function () {
              var r = await A.files.saveText("COMPATIBILITY_MATRIX.md", A.capabilities.markdown(rep), "text/markdown");
              UI.toast(r.ok ? "تم تصدير التقرير" : "تعذّر التصدير", r.ok ? "ok" : "error");
            } })
          ])
        ]));
        body.appendChild(UI.section("حصيلة الحالات", [
          D.el("div", { class: "kpis" }, Object.keys(counts).map(function (k) {
            return UI.kpi(A.capabilities.STATUS_AR[k] || k, counts[k]);
          }))
        ]));
        var ct = D.el("table", { class: "matrix" }, [
          D.el("thead", {}, D.el("tr", {}, [
            D.el("th", { text: "الوحدة" }), D.el("th", { text: "الحالة" }), D.el("th", { text: "ملاحظة" })
          ]))
        ]);
        var ctb = D.el("tbody");
        rep.modules.forEach(function (m) {
          ctb.appendChild(D.el("tr", {}, [
            D.el("td", {}, [D.el("strong", { text: m.ar }), D.el("span", { class: "matrix__id", text: m.module })]),
            D.el("td", {}, UI.badge(m.statusAr || m.status, m.status === "FULLY SUPPORTED" ? "ok" : "warn")),
            D.el("td", { class: "matrix__test", text: m.note || "—" })
          ]));
        });
        ct.appendChild(ctb);
        body.appendChild(UI.section("حالة كل وحدة", ct));
        if (rep.notes.length) {
          body.appendChild(UI.section("ملاحظات البيئة", D.el("ul", { class: "hints" }, rep.notes.map(function (n) {
            return D.el("li", { class: "hints__item", text: n });
          }))));
        }
      } else {
        var caps = ctx.ps.capabilities();
        body.appendChild(D.el("div", { class: "devcard" }, [
          D.el("span", { class: "devcard__logo", text: "A" }),
          D.el("div", { class: "devcard__body" }, [
            D.el("strong", { class: "devcard__name", text: "arsinek" }),
            D.el("span", { class: "devcard__role", text: "تطوير ARTISAN" }),
            D.el("a", { class: "link devcard__link", href: (A.CONTACT || {}).url || "https://github.com/kl0l69",
              rel: "noopener noreferrer", target: "_blank", text: (A.CONTACT || {}).label || "github.com/kl0l69",
              onclick: function (ev) {
                ev.preventDefault();
                var ok = ctx.openExternal ? ctx.openExternal((A.CONTACT || {}).url) : false;
                if (!ok) UI.toast("انسخ الرابط يدويًا: " + ((A.CONTACT || {}).url || ""), "warn");
              } })
          ]),
          D.el("span", { class: "devcard__ver", text: "v" + (A.VERSION || "1.0.2") })
        ]));
        body.appendChild(UI.section("ARTISAN " + (A.VERSION || "1.0.1"), [
          D.el("p", { class: "insp__text", text: "إضافة تصميم تعمل بالكامل داخل فوتوشوب، بلا إنترنت وبلا جمع بيانات." }),
          D.el("div", { class: "insp__row" }, [D.el("span", { text: "الواجهة الخلفية" }), D.el("strong", { text: ctx.ps.isPhotoshop() ? "Photoshop UXP" : "محاكي محلي" })]),
          D.el("div", { class: "insp__row" }, [D.el("span", { text: "إصدار UXP" }), D.el("strong", { text: caps.version || "—" })]),
          D.el("div", { class: "insp__row" }, [D.el("span", { text: "طلبات الشبكة" }), D.el("strong", { text: "صفر" })]),
          D.el("div", { class: "insp__row" }, [D.el("span", { text: "تتبّع/تحليلات" }), D.el("strong", { text: "لا يوجد" })]),
          D.el("div", { class: "insp__row" }, [D.el("span", { text: "رابط المطوّر" }), D.el("strong", { text: (A.CONTACT || {}).url || "" })])
        ]));
      }
      A.icons.paint(body);
    }

    function showLogs() {
      var logs = A.log.recent(60);
      UI.modal({ title: "سجلات الإضافة", body: D.el("pre", { class: "logs", text: logs.map(function (l) {
        return l.at.slice(11, 19) + " [" + l.level + "] " + l.scope + ": " + l.message;
      }).join("\n") || "لا سجلات" }), actions: [{ label: "إغلاق", value: true }] });
    }

    async function backup() {
      var data = await A.storage.exportAll();
      var r = await A.files.saveJson("artisan-backup.json", data);
      UI.toast(r.ok ? "تم حفظ النسخة الاحتياطية" : "تعذّر الحفظ", r.ok ? "ok" : "error");
    }

    async function restore() {
      var file = await A.files.pickFile("json");
      if (!file) return;
      try {
        var obj = JSON.parse(file.data);
        var res = await A.storage.importAll(obj);
        UI.toast("تمت استعادة " + res.written + " سجلًا", "ok");
      } catch (e) { UI.toast("ملف غير صالح: " + e.message, "error"); }
    }

    async function clearData() {
      var ok = await UI.confirm("سيتم مسح الأصول والإعدادات المحفوظة. لا يمكن الرجوع.", { okLabel: "امسح", cancelLabel: "إلغاء" });
      if (!ok) return;
      var keys = await A.storage.keys();
      for (var i = 0; i < keys.length; i++) await A.storage.remove(keys[i]);
      UI.toast("تم مسح البيانات المحلية", "ok");
      ctx.rerender();
    }

    ctx.inspector(D.el("div", { class: "insp" }, [
      D.el("h4", { class: "insp__title", text: "الإصدار" }),
      D.el("div", { class: "insp__row" }, [D.el("span", { text: "الإصدار" }), D.el("strong", { text: A.VERSION || "1.0.1" })]),
      D.el("div", { class: "insp__row" }, [D.el("span", { text: "الترخيص" }), D.el("strong", { text: "MIT" })]),
      D.el("p", { class: "insp__note", text: "لا تُخزَّن كلمات مرور أو بيانات بنكية. الإضافة لا تطلب أي صلاحية شبكة في manifest." })
    ]));

    render();
    A.icons.paint(wrap);
  }

  A.modules.register({ id: "settings", ar: "الإعدادات", icon: "settings", group: "system", mount: mount });
})();
