/* ARTISAN — batch studio: queue, policies, stress test. */
(function () {
  "use strict";
  var A = window.ARTISAN, D = A.dom, C = A.controls, UI = A.ui;

  function mount(root, ctx) {
    var st = { policy: "rename", op: "texture", count: 10, preset: "ig-post", format: "png" };
    var outFolder = null;
    var queue = A.batch.createQueue({ policy: st.policy });
    var logHost = D.el("div", { class: "batch-log" });
    var progress = UI.progress(0, "0 / 0");
    var statsHost = D.el("div", { class: "batch-stats" });
    var wrap = D.el("div", { class: "page page--batch" });

    wrap.appendChild(D.el("header", { class: "page__head" }, [
      D.el("div", {}, [D.el("h1", { class: "page__title", text: "المعالجة الدفعية" }),
        D.el("p", { class: "page__sub", text: "طابور حقيقي بإيقاف واستئناف وإلغاء وإعادة محاولة وسياسة تسمية" })]),
      D.el("div", { class: "page__actions" }, [
        C.button({ label: "اختبار ضغط", icon: "bolt", onClick: stress }),
        C.button({ label: "تشغيل", icon: "play", variant: "primary", onClick: startRun })
      ])
    ]));

    var controls = D.el("div", { class: "panel" }, [
      D.el("h4", { class: "panel__title", text: "إعداد الدفعة" }),
      C.select({ label: "العملية", value: st.op, options: [
        { value: "texture", label: "إضافة ملمس" }, { value: "look", label: "لوك لوني" },
        { value: "resize", label: "تغيير المقاس" }, { value: "export", label: "تصدير فقط" }],
        onChange: function (v) { st.op = v; } }),
      C.select({ label: "الإعداد", value: st.preset, options: A.exporter.PRESETS.map(function (p) { return { value: p.id, label: p.ar }; }),
        onChange: function (v) { st.preset = v; } }),
      C.select({ label: "سياسة الأسماء", value: st.policy, options: [
        { value: "rename", label: "إعادة تسمية" }, { value: "skip", label: "تخطي" }, { value: "overwrite", label: "استبدال" }],
        onChange: function (v) { st.policy = v; queue.setPolicy(v); } }),
      C.slider({ label: "عدد الملفات", min: 1, max: 40, value: st.count, onInput: function (v) { st.count = v; } }),
      D.el("div", { class: "row" }, [
        C.button({ label: "إضافة مهام", icon: "plus", onClick: fill }),
        C.button({ label: "إيقاف", icon: "pause", variant: "ghost", onClick: function () { queue.pause(); } }),
        C.button({ label: "استئناف", icon: "play", variant: "ghost", onClick: function () { queue.resume(); } }),
        C.button({ label: "إلغاء", icon: "x", variant: "ghost", onClick: function () { queue.cancel(); } }),
        C.button({ label: "إعادة الفاشل", icon: "refresh", variant: "ghost", onClick: function () { queue.retryFailed(); } }),
        C.button({ label: "تفريغ", icon: "trash", variant: "ghost", onClick: function () { queue.clear(); render(); } })
      ])
    ]);

    var right = D.el("div", { class: "panel" }, [
      D.el("h4", { class: "panel__title", text: "التقدّم" }),
      progress, statsHost, logHost
    ]);

    wrap.appendChild(D.el("div", { class: "cols" }, [controls, right]));
    root.appendChild(wrap);

    queue.on(function (type, payload, snap) {
      if (type === "job-done" || type === "job-failed" || type === "job-start" || type === "done") {
        var line = D.el("div", { class: "batch-log__line batch-log__line--" + (type === "job-failed" ? "fail" : "ok") }, [
          D.el("span", { class: "batch-log__name", text: payload.name || "" }),
          D.el("span", { class: "batch-log__status", text: type === "job-start" ? "بدأ" : type === "done" ? "انتهى الطابور" : (type === "job-failed" ? "فشل" : "تم") }),
          D.el("span", { class: "batch-log__ms", text: (payload.ms || 0) + "ms" })
        ]);
        logHost.appendChild(line);
        logHost.scrollTop = logHost.scrollHeight;
      }
      if (snap) {
        var total = snap.total || 1;
        progress.setValue(((snap.done + snap.failed) / total) * 100, (snap.done + snap.failed) + " / " + snap.total);
        D.clear(statsHost);
        statsHost.appendChild(UI.kpi("تم", snap.done));
        statsHost.appendChild(UI.kpi("فشل", snap.failed));
        statsHost.appendChild(UI.kpi("الحالة", snap.status));
        statsHost.appendChild(UI.kpi("الزمن", queue.elapsed() + "ms"));
      }
    });

    /* one folder for the run, then the queue writes a real file per job */
    async function startRun() {
      if (!queue.state.jobs.length) { UI.toast("أضف مهام أولًا", "warn"); return; }
      if (A.files.pickFolder) {
        try { outFolder = await A.files.pickFolder(); }
        catch (e) { outFolder = null; }
        if (outFolder === null) {
          UI.toast("لم تختر مجلدًا للحفظ، فسيعمل الطابور بلا حفظ", "warn", 4000);
        }
      }
      queue.start();
    }

    function workFor(index, total) {
      return async function (jobCtx) {
        var preset = A.exporter.preset(st.preset);
        var src = A.raster.buffer(320, 320);
        A.raster.linearGradient(src, 0, 0, 320, 320, [[0, 40 + index * 3, 80, 160, 1], [1, 120, 60 + index * 2, 200, 1]]);
        var out = src;
        if (st.op === "texture") {
          var tex = A.textures.generate({ type: "grain", size: 320, intensity: 40, seed: index + 1 });
          for (var i = 0; i < out.data.length; i += 4) {
            var a = (tex.data[i + 3] / 255) * 0.5;
            out.data[i] = Math.round(out.data[i] * (1 - a) + tex.data[i] * a);
          }
        } else if (st.op === "look") {
          var lut = A.grades.buildLUT("cinema", {});
          A.grades.applyToBuffer(out.data, lut, {});
        }
        out = A.exporter.resize(out, Math.min(preset.width, 400), Math.min(preset.height, 400), "cover");
        var bytes = A.png.encode(out.data, out.w, out.h);
        var saved = await A.files.saveBinaryTo(outFolder, jobCtx.job.name, bytes);
        return { name: jobCtx.job.name, bytes: bytes.length, path: saved && saved.path, saved: !!(saved && saved.ok) };
      };
    }

    function fill() {
      var names = [];
      for (var i = 0; i < st.count; i++) {
        var base = "تصميم-" + (i % 5 + 1) + "." + st.format;
        var resolved = A.batch.resolveName(names, base, queue.state.policy);
        names.push(resolved.name);
        if (resolved.action === "skip") { continue; }
        var job = queue.add({ name: resolved.name, run: workFor(i, st.count) });
        if (resolved.action === "rename") queue.state.stats.skipped++;
      }
      UI.toast("أُضيفت " + names.length + " مهمة للطابور", "ok");
    }

    async function stress() {
      UI.toast("جارٍ اختبار 500 مهمة…", "ok");
      var res = await A.batch.stressTest(500);
      D.clear(logHost);
      logHost.appendChild(D.el("div", { class: "batch-log__line batch-log__line--ok" }, [
        D.el("span", { class: "batch-log__name", text: "اختبار ضغط 500 مهمة" }),
        D.el("span", { class: "batch-log__status", text: res.ms + "ms إجمالًا" }),
        D.el("span", { class: "batch-log__ms", text: res.perJob + "ms/مهمة" })
      ]));
      if (res.heapMB != null) {
        logHost.appendChild(D.el("div", { class: "batch-log__line" }, [
          D.el("span", { class: "batch-log__name", text: "الذاكرة" }),
          D.el("span", { class: "batch-log__status", text: res.heapMB + "MB" })
        ]));
      }
      UI.toast("اختبار الضغط: " + res.ms + "ms لـ500 مهمة", "ok");
    }

    function render() {
      progress.setValue(0, "0 / 0");
      D.clear(logHost);
    }

    ctx.inspector(D.el("div", { class: "insp" }, [
      D.el("h4", { class: "insp__title", text: "الطابور" }),
      D.el("div", { class: "insp__row" }, [D.el("span", { text: "السياسة" }), D.el("strong", { text: st.policy })]),
      D.el("p", { class: "insp__text", text: "كل مهمة تعمل على نسخة مستقلة من البكسلات، وإعادة المحاولة تبدأ من المهمة نفسها دون إعادة الدفعة." })
    ]));

    A.icons.paint(wrap);
    render();
    if (ctx.demo) { fill(); queue.start(); }
  }

  A.modules.register({ id: "batch", ar: "المعالجة الدفعية", icon: "batch", group: "deliver", mount: mount });
})();
