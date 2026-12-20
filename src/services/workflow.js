/* ARTISAN — workflow builder.
   A workflow is an ordered list of steps that call module actions. It can be
   saved, exported as JSON, imported again and run with a live progress trail. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(require("../core/util.js"), require("../core/log.js"));
  else { root.ARTISAN = root.ARTISAN || {}; root.ARTISAN.workflow = factory(root.ARTISAN.util, root.ARTISAN.log); }
})(typeof globalThis !== "undefined" ? globalThis : this, function (U, log) {
  "use strict";

  var TEMPLATES = [
    { id: "social-post", ar: "منشور سوشيال كامل", steps: [
      { module: "composition", action: "guides", args: { type: "thirds" } },
      { module: "color", action: "look", args: { look: "cinema" } },
      { module: "textures", action: "apply", args: { type: "grain", intensity: 30 } },
      { module: "export", action: "run", args: { preset: "ig-post" } }
    ] },
    { id: "print-ready", ar: "تجهيز طباعة", steps: [
      { module: "composition", action: "guides", args: { type: "safe" } },
      { module: "qc", action: "run", args: {} },
      { module: "export", action: "run", args: { preset: "print-a4" } }
    ] },
    { id: "arabic-card", ar: "بطاقة عربية", steps: [
      { module: "typography", action: "justify", args: { kashida: true } },
      { module: "shadows", action: "apply", args: { kind: "drop", distance: 12, blur: 18, opacity: 38 } },
      { module: "export", action: "run", args: { preset: "card" } }
    ] }
  ];

  function create(name, steps) {
    return { id: U.uid("wf"), name: name || "سير عمل جديد", steps: (steps || []).slice(), createdAt: new Date().toISOString() };
  }

  function addStep(wf, step) {
    wf.steps.push(Object.assign({ id: U.uid("step") }, step));
    return wf;
  }

  function moveStep(wf, id, delta) {
    var i = -1, k;
    for (k = 0; k < wf.steps.length; k++) if (wf.steps[k].id === id) i = k;
    var j = i + delta;
    if (i < 0 || j < 0 || j >= wf.steps.length) return wf;
    var tmp = wf.steps[i];
    wf.steps[i] = wf.steps[j];
    wf.steps[j] = tmp;
    return wf;
  }

  function removeStep(wf, id) {
    wf.steps = wf.steps.filter(function (s) { return s.id !== id; });
    return wf;
  }

  async function run(wf, executor, ctx, onStep) {
    var trail = [];
    for (var i = 0; i < wf.steps.length; i++) {
      var step = wf.steps[i];
      var t0 = Date.now();
      if (onStep) onStep("start", step, i);
      try {
        var out = await executor(step, ctx);
        var rec = { step: step, ok: true, ms: Date.now() - t0, out: out };
        trail.push(rec);
        if (onStep) onStep("done", step, i, rec);
      } catch (err) {
        var fail = { step: step, ok: false, ms: Date.now() - t0, error: String(err && err.message || err) };
        trail.push(fail);
        if (onStep) onStep("failed", step, i, fail);
        log.warn("workflow", "توقف سير العمل عند " + (step.module || "") + "." + (step.action || ""));
        return { ok: false, trail: trail, failedAt: i };
      }
    }
    return { ok: true, trail: trail };
  }

  function toJson(wf) { return JSON.stringify({ format: "artisan-workflow", version: 1, workflow: wf }, null, 2); }

  function fromJson(text) {
    var obj = typeof text === "string" ? JSON.parse(text) : text;
    if (!obj || obj.format !== "artisan-workflow" || !obj.workflow) throw new Error("ملف سير عمل غير صالح");
    var wf = obj.workflow;
    if (!Array.isArray(wf.steps)) throw new Error("سير العمل لا يحتوي خطوات");
    return wf;
  }

  return { TEMPLATES: TEMPLATES, create: create, addStep: addStep, moveStep: moveStep,
    removeStep: removeStep, run: run, toJson: toJson, fromJson: fromJson };
});
