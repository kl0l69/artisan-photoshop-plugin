/* ARTISAN — bulk personalisation service.
   Data-driven, not duplicated design: one template, many records, validated
   fields, deterministic file names and a completion report. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(require("../core/util.js"), require("../core/log.js"));
  else { root.ARTISAN = root.ARTISAN || {}; root.ARTISAN.bulk = factory(root.ARTISAN.util, root.ARTISAN.log); }
})(typeof globalThis !== "undefined" ? globalThis : this, function (U, log) {
  "use strict";

  var SAMPLE = "name,title,achievement,date,id\n" +
    "سارة أحمد,طالبة,المركز الأول,2026-06-01,S-1001\n" +
    "محمد علي,طالب,شهادة تفوق,2026-06-01,S-1002\n";

  function parseCsv(text) {
    var rows = [], field = "", row = [], inQuotes = false, i = 0;
    var src = String(text || "").replace(/^\uFEFF/, "");
    while (i < src.length) {
      var ch = src[i];
      if (inQuotes) {
        if (ch === '"' && src[i + 1] === '"') { field += '"'; i += 2; continue; }
        if (ch === '"') { inQuotes = false; i++; continue; }
        field += ch; i++; continue;
      }
      if (ch === '"') { inQuotes = true; i++; continue; }
      if (ch === ",") { row.push(field); field = ""; i++; continue; }
      if (ch === "\n" || ch === "\r") {
        if (field.length || row.length) { row.push(field); rows.push(row); }
        row = []; field = ""; i += ch === "\r" && src[i + 1] === "\n" ? 2 : 1; continue;
      }
      field += ch; i++;
    }
    if (field.length || row.length) { row.push(field); rows.push(row); }
    if (!rows.length) return { headers: [], rows: [], error: "الملف فارغ" };
    var headers = rows.shift().map(function (h) { return h.trim(); });
    var records = rows.filter(function (r) { return r.some(function (c) { return String(c).trim() !== ""; }); })
      .map(function (r, index) {
        var rec = { __index: index };
        headers.forEach(function (h, k) { rec[h] = String(r[k] == null ? "" : r[k]).trim(); });
        return rec;
      });
    return { headers: headers, rows: records, count: records.length };
  }

  function validate(records, opts) {
    opts = opts || {};
    var required = opts.required || [];
    var uniqueBy = opts.uniqueBy || null;
    var seen = {}, issues = [], valid = [];
    records.forEach(function (rec, i) {
      var problems = [];
      required.forEach(function (field) {
        if (!rec[field]) problems.push({ field: field, ar: "قيمة ناقصة في الحقل: " + field });
      });
      if (uniqueBy && rec[uniqueBy]) {
        if (seen[uniqueBy + ":" + rec[uniqueBy]] != null) problems.push({ field: uniqueBy, ar: "قيمة مكررة: " + rec[uniqueBy] });
        else seen[uniqueBy + ":" + rec[uniqueBy]] = i;
      }
      Object.keys(rec).forEach(function (k) {
        if (k === "__index") return;
        if (/[\u0000-\u001F]/.test(rec[k])) problems.push({ field: k, ar: "حرف غير صالح في " + k });
      });
      if (problems.length) issues.push({ record: i + 1, name: rec[required[0]] || ("سجل " + (i + 1)), problems: problems });
      else valid.push(rec);
    });
    return { valid: valid, issues: issues, invalid: issues.length, total: records.length };
  }

  function sanitize(value) {
    return String(value == null ? "" : value)
      .replace(/[\\/:*?"<>|]+/g, "-")
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 80) || "record";
  }

  function fileName(pattern, record, index) {
    var out = String(pattern || "{name}-{index}").replace(/\{(\w+)\}/g, function (m, key) {
      if (key === "index") return String(index + 1).padStart(3, "0");
      if (key === "date") return new Date().toISOString().slice(0, 10);
      return record[key] != null ? record[key] : "";
    });
    return sanitize(out);
  }

  function plan(records, opts) {
    opts = opts || {};
    var used = {}, jobs = [];
    records.forEach(function (rec, i) {
      var base = fileName(opts.pattern, rec, i);
      var name = base, n = 1;
      while (used[name]) { name = base + "-" + n; n++; }
      used[name] = 1;
      jobs.push({ record: rec, index: i, name: name + "." + (opts.extension || "png") });
    });
    return jobs;
  }

  function run(jobs, worker, onProgress) {
    var results = { done: [], failed: [], skipped: [] };
    return jobs.reduce(function (chain, job, i) {
      return chain.then(function () {
        return Promise.resolve()
          .then(function () { return worker(job, i); })
          .then(function (out) { results.done.push({ name: job.name, out: out }); })
          .catch(function (err) {
            results.failed.push({ name: job.name, error: String(err && err.message || err) });
          })
          .then(function () { if (onProgress) onProgress(i + 1, jobs.length, job); });
      });
    }, Promise.resolve()).then(function () { return report(results); });
  }

  function report(results) {
    return { ok: results.done.length, failed: results.failed.length, skipped: results.skipped.length,
      total: results.done.length + results.failed.length + results.skipped.length,
      failures: results.failed, at: new Date().toISOString() };
  }

  function toText(reportData) {
    var lines = ["تقرير المعالجة الدفعية", "التاريخ: " + reportData.at,
      "ناجح: " + reportData.ok, "فاشل: " + reportData.failed, "متخطّى: " + reportData.skipped, ""];
    if (reportData.failures.length) {
      lines.push("الإخفاقات:");
      reportData.failures.forEach(function (f) { lines.push("- " + f.name + ": " + f.error); });
    }
    return lines.join("\n");
  }

  return { SAMPLE: SAMPLE, parseCsv: parseCsv, validate: validate, sanitize: sanitize,
    fileName: fileName, plan: plan, run: run, report: report, toText: toText };
});
