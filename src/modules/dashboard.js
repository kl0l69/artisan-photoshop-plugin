/* ARTISAN — dashboard: document snapshot, quick actions, recent work, hints. */
(function () {
  "use strict";
  var A = window.ARTISAN, D = A.dom, C = A.controls, UI = A.ui;

  function mount(root, ctx) {
    var ps = ctx.ps, doc = ps.getDocument();
    var wrap = D.el("div", { class: "page page--dashboard" });

    wrap.appendChild(D.el("header", { class: "page__head" }, [
      D.el("div", {}, [
        D.el("h1", { class: "page__title", text: "ARTISAN" }),
        D.el("p", { class: "page__sub", text: A.i18n.t("app.tagline") })
      ]),
      D.el("div", { class: "page__badges" }, [
        UI.badge(A.i18n.t("status.offline"), "ok"),
        UI.badge("v" + (A.VERSION || "1.0.1"), "neutral")
      ])
    ]));

    /* document snapshot */
    var snapBody;
    if (doc) {
      snapBody = D.el("div", { class: "snap" }, [
        UI.kpi("المستند", doc.name, doc.colorMode),
        UI.kpi("المقاس", doc.width + "×" + doc.height, "px"),
        UI.kpi("الدقة", Math.round(doc.resolution) + " ppi"),
        UI.kpi("الطبقات", doc.layerCount, ps.isPhotoshop() ? "فوتوشوب" : "محاكي محلي")
      ]);
    } else {
      snapBody = D.el("div", { class: "snap snap--empty" }, [
        UI.empty(A.i18n.t("status.noDoc"), A.i18n.t("empty.noDoc"), "layers"),
        C.button({ label: "إنشاء مستند تجريبي", icon: "plus", variant: "primary", onClick: function () {
          ps.createDocument({ width: 1600, height: 1200, resolution: 72, name: "ARTISAN-Demo" });
          UI.toast("تم إنشاء مستند تجريبي", "ok");
          ctx.rerender();
        } })
      ]);
    }
    wrap.appendChild(UI.section("لقطة المستند", snapBody));

    /* quick actions */
    var quick = [
      { id: "textures", label: "ملمس", icon: "texture" },
      { id: "color", label: "لوك لوني", icon: "palette" },
      { id: "shadows", label: "ظل", icon: "shadow" },
      { id: "shapes", label: "نمط", icon: "shapes" },
      { id: "typography", label: "نص عربي", icon: "type" },
      { id: "export", label: "تصدير", icon: "export" }
    ];
    var quickGrid = D.el("div", { class: "quick" }, quick.map(function (q) {
      var b = D.el("button", { class: "quick__item", type: "button" }, [
        D.el("span", { class: "quick__ico", "data-icon": q.icon }),
        D.el("span", { class: "quick__label", text: q.label })
      ]);
      b.addEventListener("click", function () { ctx.go(q.id); });
      return b;
    }));
    wrap.appendChild(UI.section("إجراءات سريعة", quickGrid));

    /* recent work from local storage */
    var recentHost = D.el("div", { class: "recent" });
    wrap.appendChild(UI.section("آخر المشاريع", recentHost, [
      C.button({ label: "تحديث", icon: "refresh", variant: "ghost", onClick: loadRecent })
    ]));

    async function loadRecent() {
      D.clear(recentHost);
      var list = await ctx.storage.get("recent", []);
      if (!list.length) {
        recentHost.appendChild(UI.empty("لا يوجد عمل محفوظ بعد", "أي أصل تولّده أو لوك تطبّقه يظهر هنا", "folder"));
        return;
      }
      list.slice(0, 6).forEach(function (item) {
        recentHost.appendChild(D.el("div", { class: "recent__item" }, [
          D.el("span", { class: "recent__dot" }),
          D.el("div", { class: "recent__body" }, [
            D.el("strong", { text: item.title }),
            D.el("span", { class: "recent__meta", text: item.kind + " · " + new Date(item.at).toLocaleString("ar-EG") })
          ])
        ]));
      });
    }

    /* contextual hints */
    var hints = [];
    if (!doc) hints.push("افتح مستندًا أو أنشئ مستندًا تجريبيًا لتبدأ.");
    else {
      if (doc.resolution < 150 && doc.width > 1500) hints.push("المقاس كبير والدقة منخفضة: للطباعة ارفع الدقة إلى 300ppi.");
      if (doc.layerCount < 2) hints.push("اعمل على طبقة منفصلة لكل تعديل حتى تستطيع الرجوع بسهولة.");
      if (doc.width === doc.height) hints.push("المقاس مربع: مناسب لإنستجرام، ولن يصلح للستوري دون قص.");
    }
    hints.push("كل الأدوات تعمل محليًا: لا اتصال شبكي ولا إرسال أي بيانات.");
    wrap.appendChild(UI.section("تلميحات", D.el("ul", { class: "hints" }, hints.map(function (h) {
      return D.el("li", { class: "hints__item", text: h });
    }))));

    root.appendChild(wrap);
    A.icons.paint(wrap);
    loadRecent();
    ctx.inspector(D.el("div", { class: "insp" }, [
      D.el("h4", { class: "insp__title", text: "حالة النظام" }),
      D.el("div", { class: "insp__row" }, [D.el("span", { text: "الواجهة" }), D.el("strong", { text: ps.isPhotoshop() ? "Photoshop UXP" : "محاكي محلي" })]),
      D.el("div", { class: "insp__row" }, [D.el("span", { text: "الميزات المسجّلة" }), D.el("strong", { text: String(A.registry.all().length) })]),
      D.el("div", { class: "insp__row" }, [D.el("span", { text: "اللغة" }), D.el("strong", { text: A.i18n.getLocale() === "ar" ? "العربية" : "English" })])
    ]));
  }

  A.modules.register({ id: "dashboard", ar: "الرئيسية", icon: "spark", group: "create", mount: mount });
})();
