/* ARTISAN — workflow builder. */
(function () {
  "use strict";
  var A = window.ARTISAN, D = A.dom, C = A.controls, UI = A.ui;

  function mount(root, ctx) {
    var wf = A.workflow.create("سير عملي", A.workflow.TEMPLATES[0].steps);
    var listHost = D.el("div", { class: "wf-list" });
    var trailHost = D.el("div", { class: "batch-log" });
    var wrap = D.el("div", { class: "page page--workflow" });

    wrap.appendChild(D.el("header", { class: "page__head" }, [
      D.el("div", {}, [D.el("h1", { class: "page__title", text: "سير العمل" }),
        D.el("p", { class: "page__sub", text: "رتّب خطوات من أدوات الإضافة، شغّلها بالترتيب، وصدّرها JSON" })]),
      D.el("div", { class: "page__actions" }, [
        C.button({ label: "تصدير JSON", icon: "download", onClick: exportJson }),
        C.button({ label: "استيراد", icon: "upload", onClick: importJson }),
        C.button({ label: "تشغيل", icon: "play", variant: "primary", onClick: runAll })
      ])
    ]));

    var templates = D.el("div", { class: "presets" });
    A.workflow.TEMPLATES.forEach(function (t) {
      var b = D.el("button", { class: "preset", type: "button", text: t.ar });
      b.addEventListener("click", function () {
        wf = A.workflow.create(t.ar, t.steps.map(function (s) { return Object.assign({}, s); }));
        render();
      });
      templates.appendChild(b);
    });

    var addPanel = D.el("div", { class: "panel" }, [
      D.el("h4", { class: "panel__title", text: "إضافة خطوة" }),
      C.select({ label: "الأداة", value: "color", options: [
        { value: "color", label: "لوك لوني" }, { value: "textures", label: "ملمس" },
        { value: "shadows", label: "ظل" }, { value: "composition", label: "أدلة" },
        { value: "typography", label: "كشيدة/نص" }, { value: "qc", label: "فحص جودة" }, { value: "export", label: "تصدير" }],
        onChange: function (v) { st.tool = v; } }),
      C.button({ label: "أضف للخطة", icon: "plus", onClick: add })
    ]);

    wrap.appendChild(UI.section("قوالب جاهزة", templates));
    wrap.appendChild(D.el("div", { class: "cols" }, [
      D.el("div", { class: "panel" }, [D.el("h4", { class: "panel__title", text: "الخطوات" }), listHost]),
      D.el("div", {}, [addPanel, D.el("div", { class: "panel" }, [D.el("h4", { class: "panel__title", text: "سجل التشغيل" }), trailHost])])
    ]));
    root.appendChild(wrap);
    var st = { tool: "color" };

    function add() {
      var defaults = {
        color: { module: "color", action: "look", args: { look: "cinema" } },
        textures: { module: "textures", action: "apply", args: { type: "grain", intensity: 35 } },
        shadows: { module: "shadows", action: "apply", args: { kind: "drop", distance: 12, blur: 18, opacity: 40 } },
        composition: { module: "composition", action: "guides", args: { type: "thirds" } },
        typography: { module: "typography", action: "justify", args: { kashida: true } },
        qc: { module: "qc", action: "run", args: {} },
        export: { module: "export", action: "run", args: { preset: "ig-post" } }
      };
      A.workflow.addStep(wf, defaults[st.tool]);
      render();
    }

    function render() {
      D.clear(listHost);
      if (!wf.steps.length) { listHost.appendChild(UI.empty("لا خطوات", "أضف خطوة أو اختر قالبًا", "flow")); return; }
      wf.steps.forEach(function (s, i) {
        var row = D.el("div", { class: "wf-step" }, [
          D.el("span", { class: "wf-step__num", text: String(i + 1) }),
          D.el("div", { class: "wf-step__body" }, [
            D.el("strong", { text: s.module + " · " + s.action }),
            D.el("span", { class: "wf-step__meta", text: JSON.stringify(s.args) })
          ]),
          D.el("div", { class: "wf-step__acts" }, [
            C.button({ label: "", icon: "arrowLeft", variant: "ghost", onClick: function () { A.workflow.moveStep(wf, s.id, -1); render(); } }),
            C.button({ label: "", icon: "arrowRight", variant: "ghost", onClick: function () { A.workflow.moveStep(wf, s.id, 1); render(); } }),
            C.button({ label: "", icon: "trash", variant: "ghost", onClick: function () { A.workflow.removeStep(wf, s.id); render(); } })
          ])
        ]);
        listHost.appendChild(row);
      });
      A.icons.paint(listHost);
    }

    async function runAll() {
      D.clear(trailHost);
      var res = await A.workflow.run(wf, ctx.executeStep, ctx, function (phase, step, i, rec) {
        if (phase === "done" || phase === "failed") {
          trailHost.appendChild(D.el("div", { class: "batch-log__line batch-log__line--" + (phase === "done" ? "ok" : "fail") }, [
            D.el("span", { class: "batch-log__name", text: (i + 1) + ". " + step.module + "." + step.action }),
            D.el("span", { class: "batch-log__status", text: phase === "done" ? "تم" : "فشل" }),
            D.el("span", { class: "batch-log__ms", text: (rec && rec.ms || 0) + "ms" })
          ]));
        }
      });
      UI.toast(res.ok ? "انتهى سير العمل بنجاح" : "توقف سير العمل", res.ok ? "ok" : "warn");
      ctx.recent({ title: "تشغيل سير عمل: " + wf.name, kind: "سير العمل" });
    }

    async function exportJson() {
      var r = await A.files.saveText("artisan-workflow.json", A.workflow.toJson(wf), "application/json");
      UI.toast(r.ok ? "تم تصدير سير العمل" : "تعذّر التصدير", r.ok ? "ok" : "error");
    }

    async function importJson() {
      var file = await A.files.pickFile("json");
      if (!file) return;
      try {
        wf = A.workflow.fromJson(file.data);
        render();
        UI.toast("تم استيراد سير العمل", "ok");
      } catch (e) { UI.toast("ملف غير صالح: " + e.message, "error"); }
    }

    ctx.inspector(D.el("div", { class: "insp" }, [
      D.el("h4", { class: "insp__title", text: "سير العمل" }),
      D.el("div", { class: "insp__row" }, [D.el("span", { text: "الاسم" }), D.el("strong", { text: wf.name })]),
      D.el("div", { class: "insp__row" }, [D.el("span", { text: "الخطوات" }), D.el("strong", { text: String(wf.steps.length) })]),
      D.el("p", { class: "insp__text", text: "الخطوات تستدعي نفس دوال الوحدات، لذلك سلوك سير العمل مطابق لسلوك الأداة يدويًا." })
    ]));

    render();
    A.icons.paint(wrap);
  }

  A.modules.register({ id: "workflow", ar: "سير العمل", icon: "flow", group: "deliver", mount: mount });
})();
