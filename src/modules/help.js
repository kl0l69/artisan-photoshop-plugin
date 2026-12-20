/* ARTISAN — Help & Feedback Center. */
(function () {
  "use strict";
  var A = window.ARTISAN, D = A.dom, C = A.controls, UI = A.ui;

  var FAQ = [
    { q: "هل تعمل الإضافة بدون إنترنت؟", a: "نعم. كل التوليد والحساب والتصدير يتم داخل جهازك. الإنترنت مطلوب فقط عند فتح رابط خارجي من مكتب الموارد أو البحث في منصة أصول، وبضغطتك أنت." },
    { q: "أين تُحفظ بياناتي؟", a: "في مساحة تخزين الإضافة على جهازك فقط: المفضلة، مواردك، إعدادات الاتجاهات. لا يوجد خادم ولا حساب ولا مزامنة." },
    { q: "لماذا لا تظهر بعض الخطوط؟", a: "الخطوط تأتي من نظام التشغيل. الإضافة تعرض المتاح وتقيس أبعاده، وإن غاب خط استُبدل بخط احتياطي مع تنبيه بدل أن يختفي النص." },
    { q: "كيف أتأكد أن التصدير صحيح؟", a: "شغّل فحص الجودة قبل التصدير: يقيس التباين، حدود الأمان، تجاوز النص، ودقة المقاس. التقرير يُحفظ معك كملف." },
    { q: "هل يمكن الرجوع عن تغيير الاتجاه؟", a: "نعم، من الإعدادات اختر الثيم الافتراضي، أو طبّق اتجاهًا آخر. الاتجاهات تغيّر المظهر فقط ولا تمس الملف." },
    { q: "كيف أستخدم التشغيل الدفعي؟", a: "جهّز CSV بعمود name على الأقل، استورده، راجع عدد الصفوف الصالحة والمرفوضة، ثم عاين ثلاث بطاقات قبل تشغيل الدفعة. تُحفظ الصور والتقرير معك." },
    { q: "ماذا يعني «غير مختبر داخل Photoshop»؟", a: "يعني أن المنطق والحسابات مختبرة آليًا، لكن التشغيل داخل Photoshop نفسه لم يُنفَّذ بعد على جهاز المطوّر. جرّب على ملف تجريبي أولًا." }
  ];

  var SHORTCUTS = [
    ["Ctrl/Cmd + K", "لوحة الأوامر السريعة"],
    ["Ctrl/Cmd + S", "تصدير سريع للعنصر الحالي"],
    ["Ctrl/Cmd + Shift + Q", "تشغيل فحص الجودة"],
    ["Esc", "إغلاق النافذة المنبثقة"]
  ];

  function mount(root, ctx) {
    var wrap = D.el("div", { class: "page page--help" });
    wrap.appendChild(D.el("header", { class: "page__head" }, [
      D.el("div", { class: "page__headmark" }, [
        D.el("img", { class: "page__mark", src: "assets/anaconda-3d-head.png", alt: "ARTISAN", width: 56, height: 56 }),
        D.el("div", {}, [D.el("h1", { class: "page__title", text: "المساعدة والملاحظات" }),
          D.el("p", { class: "page__sub", text: "أسئلة شائعة، اختصارات، ونموذج يفتح ملاحظتك في واتساب أو تيليغرام أو البريد" })])
      ])
    ]));

    var faq = D.el("section", { class: "panel" });
    faq.appendChild(D.el("h3", { class: "section__title", text: "أسئلة شائعة" }));
    FAQ.forEach(function (item, i) {
      var body = D.el("p", { class: "faq__a", text: item.a });
      body.hidden = i !== 0;
      var head = D.el("button", { class: "faq__q", type: "button" }, [
        D.el("span", { text: item.q }), D.el("span", { class: "faq__sign", text: i === 0 ? "−" : "+" })
      ]);
      head.addEventListener("click", function () {
        body.hidden = !body.hidden;
        head.querySelector(".faq__sign").textContent = body.hidden ? "+" : "−";
      });
      faq.appendChild(D.el("div", { class: "faq" }, [head, body]));
    });
    wrap.appendChild(faq);

    var sc = D.el("section", { class: "panel" });
    sc.appendChild(D.el("h3", { class: "section__title", text: "اختصارات" }));
    var tbl = D.el("table", { class: "table" });
    SHORTCUTS.forEach(function (s) {
      tbl.appendChild(D.el("tr", {}, [D.el("th", {}, [D.el("kbd", { text: s[0] })]), D.el("td", { text: s[1] })]));
    });
    sc.appendChild(tbl);
    wrap.appendChild(sc);

    var fb = D.el("section", { class: "panel" });
    var kind = C.select({ label: "النوع", value: "idea", options: [
      { value: "bug", label: "خطأ" }, { value: "idea", label: "اقتراح" }, { value: "question", label: "سؤال" }] });
    var msg = D.el("textarea", { class: "input input--area", rows: 4, dir: "auto", placeholder: "اكتب الملاحظة…" });
    var out = D.el("pre", { class: "code", hidden: true });
    fb.appendChild(D.el("h3", { class: "section__title", text: "أرسل ملاحظة" }));
    fb.appendChild(D.el("p", { class: "panel__hint", text: "الملاحظة تُفتح في واتساب أو تيليغرام أو بريدك بضغطة منك. الإضافة لا ترسل شيئًا من نفسها ولا تتصل بأي خادم." }));
    fb.appendChild(kind);
    fb.appendChild(msg);
    fb.appendChild(D.el("div", { class: "panel__row panel__row--tight" }, [
      C.button({ label: "جهّز الملاحظة", icon: "copy", variant: "primary", onClick: async function () {
        var text = msg.value.trim();
        if (!text) { UI.toast("اكتب الملاحظة أولًا", "warn"); return; }
        var body = ["نوع الملاحظة: " + kind.getValue(), "الإصدار: " + (A.VERSION || "1.1.0"),
          "البيئة: " + (A.caps && A.caps.summary ? A.caps.summary() : "—"), "", text].join("\n");
        out.hidden = false;
        out.textContent = body;
        try { await navigator.clipboard.writeText(body); UI.toast("نُسخت الملاحظة", "ok"); }
        catch (e) { UI.toast("الملاحظة جاهزة أدناه", "ok"); }
      } }),
      C.button({ label: "عن المطوّر", icon: "user", variant: "ghost", onClick: function () { A.nav && A.nav.go("developer"); } })
    ]));
    fb.appendChild(D.el("div", { class: "panel__row panel__row--tight" }, [
      C.button({ label: "إرسال بواتساب", icon: "phone", onClick: function () { send("wa"); } }),
      C.button({ label: "إرسال بتيليغرام", icon: "send", onClick: function () { send("tg"); } }),
      C.button({ label: "إرسال بالبريد", icon: "mail", onClick: function () { send("mail"); } })
    ]));
    fb.appendChild(out);
    wrap.appendChild(fb);
    root.appendChild(wrap);

    function noteText() {
      var text = msg.value.trim();
      var head = "ملاحظة على ARTISAN (" + (A.VERSION || "1.1.4") + ") — " + kind.getValue();
      return text ? head + "\n" + text : head;
    }

    function send(channel) {
      var body = noteText();
      var url;
      if (channel === "wa") url = "https://wa.me/201023089272?text=" + encodeURIComponent(body);
      else if (channel === "tg") url = "https://t.me/nllo7?text=" + encodeURIComponent(body);
      else url = "mailto:ayrn194@gmail.com?subject=" + encodeURIComponent("ملاحظة على ARTISAN") + "&body=" + encodeURIComponent(body);
      out.hidden = false;
      out.textContent = body;
      if (!ctx.openExternal || !ctx.openExternal(url)) UI.toast("تعذّر فتح التطبيق: " + url, "warn", 5000);
    }

    ctx.inspector(D.el("div", { class: "insp" }, [
      D.el("h4", { class: "insp__title", text: "المساعدة" }),
      D.el("div", { class: "insp__row" }, [D.el("span", { text: "أسئلة" }), D.el("strong", { text: String(FAQ.length) })]),
      D.el("p", { class: "insp__text", text: "كل الإجابات تصف سلوك الإضافة الفعلي، بما فيها ما لم يُختبر بعد." })
    ]));
    A.icons.paint(wrap);
  }

  A.modules.register({ id: "help", ar: "المساعدة", icon: "help", group: "system", mount: mount });
})();
