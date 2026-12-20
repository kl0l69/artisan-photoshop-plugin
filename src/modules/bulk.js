/* ARTISAN — Bulk Studio: CSV in, many personalised cards out, with a report. */
(function () {
  "use strict";
  var A = window.ARTISAN, D = A.dom, C = A.controls, UI = A.ui;
  var FIELDS = ["name", "title", "achievement", "date", "id"];

  function mount(root, ctx) {
    var B = A.bulk;
    var st = { csv: B.SAMPLE, parsed: null, checked: null, pattern: "{name}-{id}", size: "1080x1350",
      accent: "#2F6F6B", theme: "light", running: false, lastReport: null };
    var previewHost = D.el("div", { class: "bulk__preview" });
    var statusHost = D.el("div", { class: "bulk__status" });
    var wrap = D.el("div", { class: "page page--bulk" });

    wrap.appendChild(D.el("header", { class: "page__head" }, [
      D.el("div", {}, [D.el("h1", { class: "page__title", text: "الاستوديو الدفعي" }),
        D.el("p", { class: "page__sub", text: "ملف CSV واحد، تحقّق من الحقول، معاينة، ثم صور جاهزة مع تقرير" })]),
      D.el("div", { class: "page__actions" }, [
        C.button({ label: "استيراد CSV", icon: "upload", onClick: importCsv }),
        C.button({ label: "معاينة", icon: "eye", onClick: preview }),
        C.button({ label: "تشغيل الدفعة", icon: "play", variant: "primary", onClick: runBatch })
      ])
    ]));

    var area = D.el("textarea", { class: "input input--area input--mono", rows: 7, dir: "ltr", spellcheck: "false" });
    area.value = st.csv;
    area.addEventListener("input", function () { st.csv = area.value; parse(); });

    wrap.appendChild(D.el("section", { class: "panel" }, [
      D.el("div", { class: "panel__row panel__row--tight" }, [
        C.button({ label: "نموذج", icon: "file", variant: "ghost", onClick: function () { area.value = B.SAMPLE; st.csv = B.SAMPLE; parse(); } }),
        C.button({ label: "مسح", icon: "trash", variant: "ghost", onClick: function () { area.value = ""; st.csv = ""; parse(); } })
      ]),
      D.el("label", { class: "field__label", text: "بيانات CSV (أول سطر رؤوس الأعمدة)" }),
      area,
      D.el("p", { class: "panel__hint", text: "الأعمدة المتوقعة: " + FIELDS.join(", ") + ". القيم التي تحتوي فاصلة تُوضع بين علامتي تنصيص." })
    ]));

    wrap.appendChild(D.el("section", { class: "panel" }, [
      D.el("div", { class: "panel__row" }, [
        C.text({ label: "نمط اسم الملف", value: st.pattern, onInput: function (v) { st.pattern = v; } }),
        C.select({ label: "المقاس", value: st.size, options: [
          { value: "1080x1350", label: "1080 × 1350 (منشور)" }, { value: "1080x1080", label: "1080 × 1080 (مربع)" },
          { value: "1920x1080", label: "1920 × 1080 (شاشة)" }], onChange: function (v) { st.size = v; } }),
        C.select({ label: "الثيم", value: st.theme, options: [{ value: "light", label: "فاتح" }, { value: "dark", label: "داكن" }],
          onChange: function (v) { st.theme = v; } }),
        D.el("div", { class: "field" }, [D.el("label", { class: "field__label", text: "لون التمييز" }),
          (function () { var ci = D.el("input", { type: "color", class: "input--color", value: st.accent });
            ci.addEventListener("input", function () { st.accent = ci.value; }); return ci; })()])
      ])
    ]));

    wrap.appendChild(statusHost);
    wrap.appendChild(D.el("h3", { class: "section__title", text: "المعاينة" }));
    wrap.appendChild(previewHost);
    root.appendChild(wrap);

    function parse() {
      st.parsed = B.parseCsv(st.csv);
      st.checked = st.parsed.rows ? B.validate(st.parsed.rows, { required: ["name"], uniqueBy: "id" }) : null;
      renderStatus();
    }

    function renderStatus() {
      D.clear(statusHost);
      var p = st.parsed || {};
      var c = st.checked || { total: 0, valid: [], invalid: 0, issues: [] };
      statusHost.appendChild(D.el("div", { class: "status" }, [
        D.el("div", { class: "status__item" }, [D.el("span", { text: "الصفوف" }), D.el("strong", { text: String(p.count || 0) })]),
        D.el("div", { class: "status__item" }, [D.el("span", { text: "صالحة" }), D.el("strong", { text: String(c.valid.length) })]),
        D.el("div", { class: "status__item" + (c.invalid ? " is-warn" : "") }, [D.el("span", { text: "مرفوضة" }), D.el("strong", { text: String(c.invalid) })]),
        D.el("div", { class: "status__item" }, [D.el("span", { text: "الأعمدة" }), D.el("strong", { text: String((p.headers || []).length) })])
      ]));
      if (p.error) statusHost.appendChild(D.el("p", { class: "notice notice--warn", text: p.error }));
      if (c.issues && c.issues.length) {
        var ul = D.el("ul", { class: "list list--warn" });
        c.issues.slice(0, 8).forEach(function (it) {
          ul.appendChild(D.el("li", { text: "سجل " + it.record + " (" + it.name + "): " + it.problems.map(function (x) { return x.ar; }).join("، ") }));
        });
        statusHost.appendChild(ul);
      }
      if (st.lastReport) {
        statusHost.appendChild(D.el("div", { class: "notice notice--ok" }, [
          D.el("strong", { text: "آخر دفعة: " }),
          D.el("span", { text: st.lastReport.ok + " ناجح، " + st.lastReport.failed + " فاشل من " + st.lastReport.total })
        ]));
      }
    }

    function cardCanvas(rec, w, h) {
      var canvas = document.createElement("canvas");
      canvas.width = w; canvas.height = h;
      var g = canvas.getContext("2d");
      var dark = st.theme === "dark";
      g.fillStyle = dark ? "#12161A" : "#FFFFFF";
      g.fillRect(0, 0, w, h);
      g.fillStyle = st.accent;
      g.fillRect(0, 0, w, Math.round(h * 0.012));
      g.fillRect(Math.round(w * 0.08), Math.round(h * 0.16), Math.round(w * 0.84), 2);
      g.fillStyle = dark ? "#F5F7F8" : "#14181B";
      g.textAlign = "right";
      g.direction = "rtl";
      g.font = "700 " + Math.round(w * 0.075) + "px system-ui, sans-serif";
      g.fillText(rec.name || "—", Math.round(w * 0.92), Math.round(h * 0.33));
      g.font = "400 " + Math.round(w * 0.038) + "px system-ui, sans-serif";
      g.fillStyle = dark ? "#A9B4BB" : "#5A656C";
      g.fillText(rec.title || "", Math.round(w * 0.92), Math.round(h * 0.40));
      g.fillStyle = st.accent;
      g.font = "700 " + Math.round(w * 0.05) + "px system-ui, sans-serif";
      g.fillText(rec.achievement || "", Math.round(w * 0.92), Math.round(h * 0.52));
      g.fillStyle = dark ? "#A9B4BB" : "#5A656C";
      g.font = "400 " + Math.round(w * 0.028) + "px system-ui, sans-serif";
      g.fillText([rec.date, rec.id].filter(Boolean).join("  ·  "), Math.round(w * 0.92), Math.round(h * 0.90));
      g.textAlign = "left";
      g.fillText("ARTISAN", Math.round(w * 0.08), Math.round(h * 0.90));
      return canvas;
    }

    function preview() {
      parse();
      D.clear(previewHost);
      var valid = (st.checked && st.checked.valid) || [];
      if (!valid.length) { previewHost.appendChild(UI.empty("لا سجلات صالحة", "استورد ملف CSV أو استخدم النموذج", "file")); return; }
      var dims = st.size.split("x").map(Number);
      valid.slice(0, 3).forEach(function (rec, i) {
        var holder = D.el("div", { class: "bulk__card" });
        holder.appendChild(cardCanvas(rec, dims[0], dims[1]));
        holder.appendChild(D.el("span", { class: "bulk__cardname", text: B.fileName(st.pattern, rec, i) + ".png" }));
        previewHost.appendChild(holder);
      });
      UI.toast("معاينة " + Math.min(3, valid.length) + " من " + valid.length + " سجلًا", "ok");
    }

    async function runBatch() {
      if (st.running) return;
      parse();
      var valid = (st.checked && st.checked.valid) || [];
      if (!valid.length) { UI.toast("لا سجلات صالحة للتشغيل", "warn"); return; }
      var jobs = B.plan(valid, { pattern: st.pattern, extension: "png" });
      var dims = st.size.split("x").map(Number);
      st.running = true;
      UI.toast("بدأت الدفعة: " + jobs.length + " ملفًا", "ok");
      var out = await B.run(jobs, function (job) {
        var canvas = cardCanvas(job.record, dims[0], dims[1]);
        return new Promise(function (resolve, reject) {
          canvas.toBlob(function (blob) {
            if (!blob) return reject(new Error("تعذّر توليد الصورة"));
            blob.arrayBuffer().then(function (buf) {
              A.files.saveBinary(job.name, new Uint8Array(buf), "image/png").then(function (r) {
                if (!r || r.ok === false) reject(new Error((r && r.reason) || "تعذّر الحفظ"));
                else resolve(job.name);
              }).catch(reject);
            }).catch(reject);
          }, "image/png");
        });
      }, function (done, total) { statusHost.setAttribute("data-progress", done + "/" + total); });
      st.running = false;
      st.lastReport = out;
      renderStatus();
      await A.files.saveText("artisan-bulk-report.txt", B.toText(out), "text/plain;charset=utf-8");
      UI.toast("انتهت الدفعة: " + out.ok + " ناجح، " + out.failed + " فاشل", out.failed ? "warn" : "ok", 4000);
    }

    async function importCsv() {
      var file = await A.files.pickFile("json");
      if (!file) return;
      area.value = file.data;
      st.csv = file.data;
      parse();
      UI.toast("استُورد " + file.name, "ok");
    }

    parse();
    ctx.inspector(D.el("div", { class: "insp" }, [
      D.el("h4", { class: "insp__title", text: "الدفعة" }),
      D.el("div", { class: "insp__row" }, [D.el("span", { text: "سجلات صالحة" }), D.el("strong", { text: String((st.checked && st.checked.valid.length) || 0) })]),
      D.el("div", { class: "insp__row" }, [D.el("span", { text: "نمط الاسم" }), D.el("code", { text: st.pattern })]),
      D.el("p", { class: "insp__text", text: "كل صورة تُرسم داخل جهازك من القالب نفسه؛ لا يُرسل أي سجل إلى أي خدمة." })
    ]));
  }

  A.modules.register({ id: "bulk", ar: "التشغيل الدفعي", icon: "grid2", group: "create", mount: mount });
})();
