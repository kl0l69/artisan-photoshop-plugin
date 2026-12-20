/* ARTISAN — local design assistant.
   Rule based, on purpose: it parses the user's sentence into a plan of real
   module actions, shows the plan, and runs it only after approval. Nothing is
   sent anywhere and no model is involved, so it works with the network cut. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(require("../core/util.js"), require("../core/log.js"));
  else { root.ARTISAN = root.ARTISAN || {}; root.ARTISAN.assistant = factory(root.ARTISAN.util, root.ARTISAN.log); }
})(typeof globalThis !== "undefined" ? globalThis : this, function (U, log) {
  "use strict";

  var RULES = [
    { id: "shadow-soft", words: ["ظل ناعم", "soft shadow"], step: { module: "shadows", action: "apply", args: { kind: "drop", distance: 14, blur: 22, opacity: 40 }, ar: "ظل ناعم" } },
    { id: "shadow-hard", words: ["ظل حاد", "hard shadow"], step: { module: "shadows", action: "apply", args: { kind: "drop", distance: 8, blur: 0, opacity: 60 }, ar: "ظل حاد" } },
    { id: "shadow-long", words: ["ظل طويل", "long shadow"], step: { module: "shadows", action: "apply", args: { kind: "long", angle: 45, length: 180, opacity: 40 }, ar: "ظل طويل" } },
    { id: "glow", words: ["توهج", "glow"], step: { module: "shadows", action: "apply", args: { kind: "glow", blur: 28, opacity: 60, color: "#66c2ff" }, ar: "توهج" } },
    { id: "grain", words: ["حبيبات", "grain", "فيلم"], step: { module: "textures", action: "apply", args: { type: "grain", intensity: 45 }, ar: "حبيبات فيلم" } },
    { id: "paper", words: ["ورق", "paper"], step: { module: "textures", action: "apply", args: { type: "paper", intensity: 40 }, ar: "ملمس ورق" } },
    { id: "concrete", words: ["خرسانة", "concrete"], step: { module: "textures", action: "apply", args: { type: "concrete", intensity: 55 }, ar: "خرسانة" } },
    { id: "noise", words: ["ضجيج", "noise"], step: { module: "textures", action: "apply", args: { type: "noise", intensity: 35 }, ar: "ضجيج" } },
    { id: "vignette", words: ["تظليل", "vignette"], step: { module: "textures", action: "apply", args: { type: "vignette", intensity: 55 }, ar: "تظليل الحواف" } },
    { id: "cinema", words: ["سينمائي", "cinematic"], step: { module: "color", action: "look", args: { look: "cinematic" }, ar: "لوك سينمائي" } },
    { id: "warm", words: ["دافئ", "warm"], step: { module: "color", action: "look", args: { look: "warm" }, ar: "لوك دافئ" } },
    { id: "cold", words: ["بارد", "cold"], step: { module: "color", action: "look", args: { look: "cool" }, ar: "لوك بارد" } },
    { id: "bw", words: ["أبيض وأسود", "black and white", "b&w"], step: { module: "color", action: "look", args: { look: "mono" }, ar: "أبيض وأسود" } },
    { id: "thirds", words: ["أثلاث", "thirds"], step: { module: "composition", action: "guides", args: { type: "thirds" }, ar: "شبكة الأثلاث" } },
    { id: "golden", words: ["ذهبية", "golden"], step: { module: "composition", action: "guides", args: { type: "golden" }, ar: "النسبة الذهبية" } },
    { id: "kashida", words: ["كشيدة", "kashida", "تسوية"], step: { module: "typography", action: "justify", args: { kashida: true }, ar: "تسوية النص بالكشيدة" } },
    { id: "qc", words: ["فحص", "جودة", "check", "quality"], step: { module: "qc", action: "run", args: {}, ar: "فحص الجودة" } },
    { id: "export", words: ["صدّر", "تصدير", "export"], step: { module: "export", action: "run", args: { preset: "ig-post" }, ar: "تصدير بإعداد إنستجرام" } }
  ];

  var HELP = [
    "ظل ناعم / ظل حاد / ظل طويل / توهج",
    "حبيبات / ورق / خرسانة / ضجيج / تظليل",
    "سينمائي / دافئ / بارد / أبيض وأسود",
    "أثلاث / نسبة ذهبية / كشيدة / فحص / تصدير"
  ];

  function parse(command) {
    var text = String(command || "").toLowerCase();
    var steps = [], matched = [];
    RULES.forEach(function (rule) {
      for (var i = 0; i < rule.words.length; i++) {
        if (text.indexOf(rule.words[i].toLowerCase()) >= 0) {
          steps.push({ id: rule.id, module: rule.step.module, action: rule.step.action,
            args: Object.assign({}, rule.step.args), ar: rule.step.ar });
          matched.push(rule.words[i]);
          break;
        }
      }
    });
    var num = text.match(/\d{1,3}/);
    if (num && steps.length) {
      var v = Math.min(100, Math.max(0, parseInt(num[0], 10)));
      steps.forEach(function (s) {
        if (s.args.intensity != null) s.args.intensity = v;
        else if (s.args.opacity != null) s.args.opacity = v;
      });
    }
    return { command: String(command || ""), steps: steps, matched: matched,
      understood: steps.length > 0, help: HELP };
  }

  async function execute(plan, executor, ctx) {
    if (!plan || !plan.steps || !plan.steps.length) return { ok: false, ran: [], reason: "لا توجد خطوات مفهومة" };
    var ran = [];
    for (var i = 0; i < plan.steps.length; i++) {
      var s = plan.steps[i];
      try {
        var out = await executor(s, ctx);
        ran.push({ step: s, ok: true, out: out });
      } catch (err) {
        ran.push({ step: s, ok: false, error: String(err && err.message || err) });
        log.warn("assistant", "فشل تنفيذ خطوة", s.id);
        return { ok: false, ran: ran, failed: s.id };
      }
    }
    return { ok: true, ran: ran };
  }

  return { RULES: RULES, HELP: HELP, parse: parse, execute: execute };
});
