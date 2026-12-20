/* ARTISAN — Developer profile page. Details supplied by the plugin owner for his own product. */
(function () {
  "use strict";
  var A = window.ARTISAN, D = A.dom, C = A.controls, UI = A.ui;

  var DEV = {
    name: "Mohamed Hussein Hassan Abdel Meguid",
    nameAr: "محمد حسين حسن عبد المجيد",
    role: "Software Developer & Graphic Designer",
    roleAr: "مطور برمجيات ومصمم جرافيك",
    whatsapp: "+201023089272",
    whatsapp2: "+201141345223",
    instagram: "@kl0l69",
    telegram: "@nllo7",
    github: "github.com/kl0l69",
    email: "ayrn194@gmail.com",
    githubUrl: "https://github.com/kl0l69"
  };

  function mount(root, ctx) {
    var wrap = D.el("div", { class: "page page--dev" });
    wrap.appendChild(D.el("header", { class: "page__head" }, [
      D.el("div", {}, [D.el("h1", { class: "page__title", text: "عن المطوّر" }),
        D.el("p", { class: "page__sub", text: "من بنى ARTISAN وكيف تصل إليه" })])
    ]));

    var card = D.el("section", { class: "dev" });
    card.appendChild(D.el("div", { class: "dev__mark" }, [D.el("img", { class: "dev__snake", src: "assets/anaconda-3d-head.png", alt: "شعار المطوّر", width: 104, height: 104 })]));
    card.appendChild(D.el("div", { class: "dev__avatar" }, [
      D.el("img", { class: "dev__avatarimg", src: "assets/avatar.jpg", alt: "صورة المطوّر", width: 96, height: 96 })
    ]));
    card.appendChild(D.el("div", { class: "dev__id" }, [
      D.el("h2", { class: "dev__name", text: DEV.name }),
      D.el("p", { class: "dev__nameAr", text: DEV.nameAr }),
      D.el("p", { class: "dev__role", text: DEV.role })
    ]));

    var rows = [
      { label: "واتساب", value: DEV.whatsapp, icon: "phone", url: "https://wa.me/201023089272", copy: DEV.whatsapp },
      { label: "واتساب", value: DEV.whatsapp2, icon: "phone", url: "https://wa.me/201141345223", copy: DEV.whatsapp2 },
      { label: "إنستغرام", value: DEV.instagram, icon: "camera", url: "https://instagram.com/kl0l69" },
      { label: "تيليغرام", value: DEV.telegram, icon: "send", url: "https://t.me/nllo7" },
      { label: "البريد", value: DEV.email, icon: "mail", url: "mailto:ayrn194@gmail.com", copy: DEV.email },
      { label: "GitHub", value: DEV.github, icon: "code", url: DEV.githubUrl }
    ];
    var list = D.el("div", { class: "dev__rows" });
    rows.forEach(function (r) {
      var row = D.el("div", { class: "dev__row" }, [
        D.el("span", { class: "dev__icon" }, D.el("span", { class: "ico", "data-icon": r.icon, "data-size": 18 })),
        D.el("span", { class: "dev__label", text: r.label }),
        D.el("span", { class: "dev__value", text: r.value, dir: "ltr" })
      ]);
      var acts = D.el("div", { class: "dev__acts" });
      if (r.url) acts.appendChild(C.button({ label: "فتح", icon: "arrowLeft", variant: "ghost", onClick: function () {
        if (!ctx.openExternal(r.url)) UI.toast("تعذّر فتح الرابط: " + r.url, "warn");
      } }));
      if (r.copy) acts.appendChild(C.button({ label: "نسخ", icon: "copy", variant: "ghost", onClick: function () { copy(r.copy); } }));
      row.appendChild(acts);
      list.appendChild(row);
    });
    card.appendChild(list);
    card.appendChild(D.el("p", { class: "dev__note", text: "ARTISAN ملك المطوّر أعلاه. هذه الصفحة هي وسيلة التواصل الرسمية الوحيدة المعتمدة داخل الإضافة." }));
    wrap.appendChild(card);

    wrap.appendChild(D.el("section", { class: "panel" }, [
      D.el("h3", { class: "section__title", text: "عن المنتج" }),
      D.el("p", { class: "panel__hint", text: "ARTISAN إضافة Photoshop مبنية على UXP، تعمل بمعظم وظائفها دون إنترنت: توليد الألوان والشبكات والنصوص والتدرجات والبطاقات، مع تحقق مدمج قبل التصدير." }),
      D.el("div", { class: "status" }, [
        D.el("div", { class: "status__item" }, [D.el("span", { text: "الإصدار" }), D.el("strong", { text: (A.VERSION || "1.1.0") })]),
        D.el("div", { class: "status__item" }, [D.el("span", { text: "المطوّر" }), D.el("strong", { text: "arsinek" })]),
        D.el("div", { class: "status__item" }, [D.el("span", { text: "الترخيص" }), D.el("strong", { text: "MIT" })])
      ])
    ]));
    root.appendChild(wrap);

    async function copy(text) {
      try { await navigator.clipboard.writeText(text); UI.toast("نُسخ: " + text, "ok", 1600); }
      catch (e) { UI.toast("انسخ يدويًا: " + text, "warn", 4000); }
    }

    ctx.inspector(D.el("div", { class: "insp" }, [
      D.el("h4", { class: "insp__title", text: "المطوّر" }),
      D.el("div", { class: "insp__row" }, [D.el("span", { text: "المطوّر" }), D.el("strong", { text: "Mohamed Hussein" })]),
      D.el("p", { class: "insp__text", text: "بيانات التواصل معروضة كما قدّمها المطوّر لمنتجِه، ولا تُجمع أو تُرسل من الإضافة." })
    ]));
    A.icons.paint(wrap);
  }

  A.modules.register({ id: "developer", ar: "عن المطوّر", icon: "user", group: "system", mount: mount });
})();
