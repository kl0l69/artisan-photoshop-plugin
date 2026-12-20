/* ARTISAN — local design assistant: sentence to plan to approved run. */
(function () {
  "use strict";
  var A = window.ARTISAN, D = A.dom, C = A.controls, UI = A.ui;

  function mount(root, ctx) {
    var st = { command: "ظل ناعم وحبيبات 40 وقاعدة ذهبية", plan: null, trail: [] };
    var planHost = D.el("div", { class: "plan" });
    var wrap = D.el("div", { class: "page page--assistant" });

    wrap.appendChild(D.el("header", { class: "page__head" }, [
      D.el("div", {}, [D.el("h1", { class: "page__title", text: "المساعد المحلي" }),
        D.el("p", { class: "page__sub", text: "جملة عربية → خطة خطوات → معاينة → موافقة. بلا نموذج خارجي وبلا إنترنت" })]),
      D.el("div", { class: "page__actions" }, [
        C.button({ label: "تفسير", icon: "spark", onClick: parse }),
        C.button({ label: "موافقة وتنفيذ", icon: "check", variant: "primary", onClick: approve })
      ])
    ]));

    var inputPanel = D.el("div", { class: "panel" }, [
      D.el("h4", { class: "panel__title", text: "اكتب ما تريده" }),
      C.text({ value: st.command, multiline: true, rows: 3, dir: "rtl", placeholder: "مثال: ظل ناعم وحبيبات 40 وقاعدة ذهبية",
        onInput: function (v) { st.command = v; } }),
      D.el("div", { class: "hints" }, A.assistant.HELP.map(function (h) {
        return D.el("p", { class: "hints__item", text: h });
      }))
    ]);

    wrap.appendChild(D.el("div", { class: "cols" }, [inputPanel, D.el("div", { class: "panel" }, [
      D.el("h4", { class: "panel__title", text: "الخطة" }), planHost
    ])]));
    root.appendChild(wrap);

    function parse() {
      st.plan = A.assistant.parse(st.command);
      renderPlan();
      if (!st.plan.understood) UI.toast("لم أفهم الطلب — جرّب أحد الأمثلة", "warn");
    }

    function renderPlan() {
      D.clear(planHost);
      if (!st.plan) { planHost.appendChild(UI.empty("لا توجد خطة بعد", "اكتب جملة واضغط «تفسير»", "robot")); return; }
      if (!st.plan.steps.length) {
        planHost.appendChild(UI.empty("لا خطوات مفهومة", "الطلب لم يطابق أي أداة. الأمثلة أسفل تشرح ما أفهمه.", "robot"));
        return;
      }
      st.plan.steps.forEach(function (s, i) {
        planHost.appendChild(D.el("div", { class: "plan__step" }, [
          D.el("span", { class: "plan__num", text: String(i + 1) }),
          D.el("div", { class: "plan__body" }, [
            D.el("strong", { text: s.ar }),
            D.el("span", { class: "plan__meta", text: s.module + "." + s.action + " " + JSON.stringify(s.args) })
          ])
        ]));
      });
      planHost.appendChild(D.el("p", { class: "insp__note", text: "لن يُنفَّذ أي شيء قبل الضغط على «موافقة وتنفيذ»." }));
    }

    async function approve() {
      if (!st.plan || !st.plan.steps.length) { parse(); if (!st.plan.steps.length) return; }
      var res = await A.assistant.execute(st.plan, ctx.executeStep, ctx);
      st.trail = res.ran;
      D.clear(planHost);
      res.ran.forEach(function (r) {
        planHost.appendChild(D.el("div", { class: "plan__step " + (r.ok ? "is-ok" : "is-fail") }, [
          D.el("span", { class: "plan__num", text: r.ok ? "✓" : "✕" }),
          D.el("div", { class: "plan__body" }, [
            D.el("strong", { text: r.step.ar }),
            D.el("span", { class: "plan__meta", text: r.ok ? "تم التنفيذ" : (r.error || "فشل") })
          ])
        ]));
      });
      UI.toast(res.ok ? "تم تنفيذ الخطة" : "توقفت الخطة عند خطوة فاشلة", res.ok ? "ok" : "warn");
    }

    ctx.inspector(D.el("div", { class: "insp" }, [
      D.el("h4", { class: "insp__title", text: "كيف يعمل" }),
      D.el("p", { class: "insp__text", text: "قواعد محلية تربط الكلمات بأدوات حقيقية في الإضافة. لا يوجد نموذج لغوي ولا إرسال للنص، لذلك النتيجة قابلة للتفسير ومتكررة." }),
      D.el("div", { class: "insp__row" }, [D.el("span", { text: "عدد القواعد" }), D.el("strong", { text: String(A.assistant.RULES.length) })])
    ]));

    renderPlan();
    A.icons.paint(wrap);
    if (ctx.demo) { parse(); }
  }

  A.modules.register({ id: "assistant", ar: "المساعد", icon: "robot", group: "create", mount: mount });
})();
