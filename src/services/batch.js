/* ARTISAN — batch engine.
   A real queue: one worker, pause/resume, cancel, per-job retry, a name
   collision policy and a stress mode that runs hundreds of jobs through the
   same code path so the numbers in the report are measured, not claimed. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(require("../core/util.js"), require("../core/log.js"));
  else { root.ARTISAN = root.ARTISAN || {}; root.ARTISAN.batch = factory(root.ARTISAN.util, root.ARTISAN.log); }
})(typeof globalThis !== "undefined" ? globalThis : this, function (U, log) {
  "use strict";

  var COLLISION = ["rename", "skip", "overwrite"];
  var STATES = ["idle", "running", "paused", "cancelled", "done"];

  function resolveName(existing, name, policy) {
    if (existing.indexOf(name) < 0) return { name: name, action: "use" };
    if (policy === "skip") return { name: name, action: "skip" };
    if (policy === "overwrite") return { name: name, action: "overwrite" };
    var dot = name.lastIndexOf(".");
    var base = dot > 0 ? name.slice(0, dot) : name;
    var ext = dot > 0 ? name.slice(dot) : "";
    var i = 1, candidate = base + "-" + i + ext;
    while (existing.indexOf(candidate) >= 0) { i++; candidate = base + "-" + i + ext; }
    return { name: candidate, action: "rename" };
  }

  function createQueue(opts) {
    opts = opts || {};
    var state = {
      status: "idle",
      jobs: [],
      policy: COLLISION.indexOf(opts.policy) >= 0 ? opts.policy : "rename",
      concurrency: 1,
      current: null,
      startedAt: null,
      finishedAt: null,
      stats: { done: 0, failed: 0, skipped: 0, retried: 0 }
    };
    var listeners = [];

    function emit(type, payload) {
      listeners.slice().forEach(function (fn) { try { fn(type, payload, snapshot()); } catch (e) { log.warn("batch", "مستمع الطابور فشل", String(e)); } });
    }

    function snapshot() {
      return {
        status: state.status,
        total: state.jobs.length,
        done: state.jobs.filter(function (j) { return j.status === "done"; }).length,
        failed: state.jobs.filter(function (j) { return j.status === "failed"; }).length,
        pending: state.jobs.filter(function (j) { return j.status === "pending"; }).length,
        skipped: state.stats.skipped,
        current: state.current ? state.current.name : null,
        stats: Object.assign({}, state.stats),
        jobs: state.jobs.map(function (j) { return { id: j.id, name: j.name, status: j.status, attempts: j.attempts, error: j.error || null, ms: j.ms || 0 }; })
      };
    }

    function add(job) {
      var entry = {
        id: job.id || U.uid("job"),
        name: job.name || ("ملف-" + (state.jobs.length + 1)),
        run: job.run,
        meta: job.meta || {},
        status: "pending",
        attempts: 0,
        error: null,
        ms: 0
      };
      state.jobs.push(entry);
      emit("add", entry);
      return entry.id;
    }

    function addMany(list) { return list.map(add); }

    function names() { return state.jobs.map(function (j) { return j.name; }); }

    async function runJob(job) {
      var t0 = Date.now();
      job.status = "running";
      job.attempts++;
      state.current = job;
      emit("job-start", job);
      try {
        await job.run({ job: job, index: state.jobs.indexOf(job), total: state.jobs.length, queue: snapshot() });
        job.status = "done";
        state.stats.done++;
        emit("job-done", job);
      } catch (err) {
        job.error = String(err && err.message || err);
        var maxAttempts = job.maxAttempts || 1;
        if (job.attempts < maxAttempts && state.status !== "cancelled") {
          state.stats.retried++;
          job.status = "pending";
          emit("job-retry", job);
        } else {
          job.status = "failed";
          state.stats.failed++;
          emit("job-failed", job);
        }
      }
      job.ms = Date.now() - t0;
      state.current = null;
    }

    async function pump() {
      if (state.status !== "running") return;
      var next = null;
      for (var i = 0; i < state.jobs.length; i++) {
        if (state.jobs[i].status === "pending") { next = state.jobs[i]; break; }
      }
      if (!next) {
        state.status = "done";
        state.finishedAt = Date.now();
        emit("done", snapshot());
        return;
      }
      await runJob(next);
      if (state.status === "running") return pump();
    }

    function start() {
      if (state.status === "running") return snapshot();
      state.status = "running";
      state.startedAt = state.startedAt || Date.now();
      emit("start", snapshot());
      pump();
      return snapshot();
    }

    function pause() {
      if (state.status === "running") {
        state.status = "paused";
        emit("pause", snapshot());
      }
      return snapshot();
    }

    function resume() {
      if (state.status === "paused") {
        state.status = "running";
        emit("resume", snapshot());
        pump();
      }
      return snapshot();
    }

    function cancel() {
      state.status = "cancelled";
      state.jobs.forEach(function (j) { if (j.status === "pending" || j.status === "running") j.status = "cancelled"; });
      emit("cancel", snapshot());
      return snapshot();
    }

    function retryFailed() {
      state.jobs.forEach(function (j) { if (j.status === "failed") { j.status = "pending"; j.attempts = 0; j.error = null; } });
      if (state.status !== "running") { state.status = "running"; pump(); }
      emit("retry-all", snapshot());
      return snapshot();
    }

    function clear() {
      state.jobs = [];
      state.status = "idle";
      state.current = null;
      state.stats = { done: 0, failed: 0, skipped: 0, retried: 0 };
      state.startedAt = null;
      state.finishedAt = null;
      emit("clear", snapshot());
      return snapshot();
    }

    function setPolicy(p) { if (COLLISION.indexOf(p) >= 0) state.policy = p; return state.policy; }

    function on(fn) { listeners.push(fn); return function () { var i = listeners.indexOf(fn); if (i >= 0) listeners.splice(i, 1); }; }

    function elapsed() { return state.startedAt ? (state.finishedAt || Date.now()) - state.startedAt : 0; }

    return { add: add, addMany: addMany, start: start, pause: pause, resume: resume, cancel: cancel,
      retryFailed: retryFailed, clear: clear, snapshot: snapshot, on: on, setPolicy: setPolicy,
      names: names, elapsed: elapsed, state: state };
  }

  /* stress test: same queue, no document, measures throughput and memory */
  async function stressTest(count, workFn) {
    var q = createQueue({ policy: "rename" });
    var i;
    for (i = 0; i < count; i++) {
      q.add({ name: "ملف-" + (i + 1) + ".png", run: workFn || function (ctx) { return ctx.index * 2; } });
    }
    var t0 = Date.now();
    q.start();
    await new Promise(function (resolve) {
      var stop = q.on(function (type) { if (type === "done") { stop(); resolve(); } });
    });
    var ms = Date.now() - t0;
    var mem = (typeof process !== "undefined" && process.memoryUsage) ? Math.round(process.memoryUsage().heapUsed / 1048576) : null;
    return { count: count, ms: ms, perJob: Math.round((ms / count) * 100) / 100, heapMB: mem, snapshot: q.snapshot() };
  }

  return { COLLISION: COLLISION, STATES: STATES, createQueue: createQueue, resolveName: resolveName, stressTest: stressTest };
});
