#!/usr/bin/env node
/* ARTISAN — automated test suite.
   Runs the real engines (not mocks) in Node and prints a per-test result line.
   Usage: node tests/run.js [--json] */
"use strict";

const path = require("path");
const fs = require("fs");
const zlib = require("zlib");

const SRC = path.join(__dirname, "..", "src");
const req = (p) => require(path.join(SRC, p));

const util = req("core/util.js");
const png = req("graphics/png.js");
const raster = req("graphics/raster.js");
const color = req("graphics/color.js");
const patterns = req("graphics/patterns.js");
const textures = req("graphics/textures.js");
const shadows = req("graphics/shadows.js");
const svg = req("graphics/svg.js");
const arabic = req("text/arabic.js");
const typography = req("text/typography.js");
const errors = req("core/errors.js");
const registry = req("core/registry.js");
const store = req("core/store.js");
const i18n = req("core/i18n.js");
const log = req("core/log.js");
const grades = req("services/grades.js");
const batch = req("services/batch.js");
const exporter = req("services/export.js");
const assistant = req("services/assistant.js");
const workflow = req("services/workflow.js");
const qc = req("services/qc.js");
const storage = req("services/storage.js");
const simulator = req("services/simulator.js");

const results = [];
const queue = [];

/* tests are queued and then run one after another, so an async test can never
   finish after the report has already been written */
function test(name, feature, fn) { queue.push({ name, feature, fn }); }
function testAsync(name, feature, fn) { queue.push({ name, feature, fn }); }

function assert(cond, message) { if (!cond) throw new Error(message || "assertion failed"); }
function eq(a, b, message) { if (a !== b) throw new Error((message || "expected equality") + ": " + a + " !== " + b); }

/* ---------- util ---------- */
test("util: clamp/lerp", "core", () => {
  eq(util.clamp(5, 0, 1), 1);
  eq(util.clamp(-5, 0, 1), 0);
  eq(util.lerp(0, 10, 0.5), 5);
  return "ok";
});
test("util: deterministic rng", "core", () => {
  const a = util.rng(42), b = util.rng(42);
  for (let i = 0; i < 5; i++) eq(a(), b());
  return "same seed, same sequence";
});
test("util: uid unique", "core", () => {
  const set = new Set();
  for (let i = 0; i < 200; i++) set.add(util.uid("t"));
  eq(set.size, 200);
  return "200/200 unique";
});
test("util: formatters", "core", () => {
  assert(util.fmtBytes(1536).indexOf("KB") >= 0);
  assert(util.fmtDuration(1250).length > 0);
  return util.fmtBytes(1536);
});

/* ---------- png ---------- */
test("png: signature, IHDR and IEND", "png", () => {
  const b = raster.buffer(8, 8);
  raster.fillRect(b, 0, 0, 8, 8, 10, 20, 30, 255);
  const bytes = png.encode(b.data, b.w, b.h);
  const sig = [137, 80, 78, 71, 13, 10, 26, 10];
  for (let i = 0; i < 8; i++) eq(bytes[i], sig[i], "signature byte " + i);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  eq(view.getUint32(8), 13, "IHDR length");
  eq(new TextDecoder().decode(bytes.subarray(12, 16)), "IHDR");
  eq(view.getUint32(16), 8, "width");
  eq(view.getUint32(20), 8, "height");
  eq(bytes[24], 8, "bit depth");
  eq(bytes[25], 6, "colour type RGBA");
  eq(new TextDecoder().decode(bytes.subarray(bytes.length - 8, bytes.length - 4)), "IEND");
  return bytes.length + " bytes";
});
test("png: idat inflates to the right scanline count", "png", () => {
  const b = raster.buffer(4, 3);
  raster.clear(b, 255, 0, 0, 255);
  const bytes = png.encode(b.data, b.w, b.h);
  let off = 8, data = null;
  while (off < bytes.length) {
    const len = new DataView(bytes.buffer, bytes.byteOffset + off).getUint32(0);
    const type = new TextDecoder().decode(bytes.subarray(off + 4, off + 8));
    if (type === "IDAT") data = Buffer.from(bytes.subarray(off + 8, off + 8 + len));
    off += 12 + len;
  }
  const raw = zlib.inflateSync(data);
  eq(raw.length, (4 * 4 + 1) * 3, "scanline bytes");
  eq(raw[0], 0, "filter byte");
  return raw.length + " raw bytes";
});

/* ---------- raster ---------- */
test("raster: blend and clear", "raster", () => {
  const b = raster.buffer(10, 10);
  raster.clear(b, 0, 0, 0, 255);
  raster.blend(b, 5, 5, 255, 255, 255, 0.5);
  const i = raster.idx(b, 5, 5);
  assert(b.data[i] > 100 && b.data[i] < 160, "blend value " + b.data[i]);
  return "mid value " + b.data[i];
});
test("raster: polygon fill", "raster", () => {
  const b = raster.buffer(100, 100);
  raster.fillPolygon(b, [[10, 10], [90, 10], [90, 90], [10, 90]], 255, 255, 255, 1);
  eq(b.data[raster.idx(b, 50, 50) + 3], 255);
  eq(b.data[raster.idx(b, 2, 2) + 3], 0);
  return "inside/outside correct";
});
test("raster: blur reduces variance", "raster", () => {
  const b = raster.buffer(40, 40);
  const rnd = util.rng(3);
  for (let i = 0; i < b.data.length; i += 4) {
    const v = Math.floor(rnd() * 255);
    b.data[i] = b.data[i + 1] = b.data[i + 2] = v; b.data[i + 3] = 255;
  }
  const before = variance(b.data);
  raster.boxBlur(b, 3, 2);
  const after = variance(b.data);
  assert(after < before, "variance " + before.toFixed(1) + " -> " + after.toFixed(1));
  return before.toFixed(0) + " -> " + after.toFixed(0);
});
function variance(data) {
  let sum = 0, sum2 = 0, n = 0;
  for (let i = 0; i < data.length; i += 4) { sum += data[i]; sum2 += data[i] * data[i]; n++; }
  return sum2 / n - Math.pow(sum / n, 2);
}
test("raster: rotate grows the bounds", "raster", () => {
  const b = raster.buffer(50, 20);
  raster.fillRect(b, 0, 0, 50, 20, 255, 255, 255, 255);
  const r = raster.rotate(b, 30);
  assert(r.w > 50 && r.h > 20, "bounds " + r.w + "x" + r.h);
  return r.w + "x" + r.h;
});
test("raster: gradient direction", "raster", () => {
  const b = raster.buffer(10, 10);
  raster.linearGradient(b, 0, 0, 0, 10, [[0, 0, 0, 0, 1], [1, 255, 255, 255, 1]]);
  assert(b.data[raster.idx(b, 0, 0)] < 20, "top dark");
  assert(b.data[raster.idx(b, 0, 9)] > 200, "bottom light");
  return "dark to light";
});

/* ---------- patterns ---------- */
test("patterns: all 9 types render", "shapes.pattern", () => {
  const ids = patterns.TYPES.map(t => t.id);
  eq(ids.length, 9);
  ids.forEach(id => {
    const b = patterns.generate({ type: id, size: 64, scale: 12, thickness: 2, density: 50, seed: 3 });
    let painted = 0;
    for (let i = 3; i < b.data.length; i += 4) if (b.data[i] > 8) painted++;
    assert(painted > 40, id + " painted only " + painted);
  });
  return ids.join(", ");
});
test("patterns: seed determinism", "shapes.pattern", () => {
  const a = patterns.generate({ type: "organic", size: 64, seed: 1 });
  const b = patterns.generate({ type: "organic", size: 64, seed: 1 });
  const c = patterns.generate({ type: "organic", size: 64, seed: 2 });
  eq(Buffer.compare(Buffer.from(a.data), Buffer.from(b.data)), 0);
  assert(Buffer.compare(Buffer.from(a.data), Buffer.from(c.data)) !== 0);
  return "deterministic";
});
test("patterns: rotation fills the corners", "shapes.pattern", () => {
  const b = patterns.generate({ type: "checkerboard", size: 64, scale: 16, angle: 30, bgAlpha: 1, fg: "#ffffff", bg: "#000000" });
  [[0, 0], [63, 0], [0, 63], [63, 63]].forEach(([x, y]) => {
    assert(b.data[raster.idx(b, x, y) + 3] > 8, "corner " + x + "," + y + " empty");
  });
  return "4/4 corners painted";
});

/* ---------- textures ---------- */
test("textures: all 18 types produce coverage", "tex.overlays", () => {
  eq(textures.TYPES.length, 18);
  textures.TYPES.forEach(t => {
    const b = textures.generate({ type: t.id, size: 64, intensity: 70, scale: 1, seed: 4 });
    let painted = 0;
    for (let i = 3; i < b.data.length; i += 4) if (b.data[i] > 4) painted++;
    assert(painted > 30, t.id + " painted " + painted);
  });
  return textures.TYPES.length + " types";
});
test("textures: chromatic aberration shifts red channel", "tex.chromatic", () => {
  const b = raster.buffer(8, 1);
  b.data[0] = 255; b.data[3] = 255;
  textures.chromatic(b, 1);
  eq(b.data[raster.idx(b, 1, 0)], 255, "red moved right");
  return "red shifted +1px";
});
test("textures: glitch keeps dimensions", "tex.chromatic", () => {
  const b = raster.buffer(32, 32);
  textures.glitch(b, 60, 5);
  eq(b.w, 32); eq(b.h, 32);
  return "32x32";
});

/* ---------- shadows ---------- */
test("shadows: all 7 kinds produce alpha", "sh.dynamic", () => {
  const shape = raster.buffer(80, 80);
  raster.fillRect(shape, 20, 20, 40, 40, 120, 180, 255, 255);
  const kinds = ["drop", "inner", "glow", "long", "rim", "cast", "relight"];
  kinds.forEach(kind => {
    const out = shadows.apply(shape, { kind, angle: 90, distance: 12, blur: 8, opacity: 50, length: 40 });
    let painted = 0;
    for (let i = 3; i < out.data.length; i += 4) if (out.data[i] > 4) painted++;
    assert(painted > 100, kind + " painted " + painted);
  });
  return kinds.length + " kinds";
});
test("shadows: drop shadow paints outside the shape", "sh.dynamic", () => {
  const shape = raster.buffer(80, 80);
  raster.fillRect(shape, 30, 30, 20, 20, 255, 255, 255, 255);
  const out = shadows.dropShadow(shape, { angle: 90, distance: 10, blur: 4, opacity: 60 });
  assert(out.w > shape.w, "padded canvas");
  let outside = 0;
  for (let y = 0; y < out.h; y++) for (let x = 0; x < out.w; x++) {
    const i = raster.idx(out, x, y);
    if (out.data[i + 3] > 8 && out.data[i] < 120) outside++;
  }
  assert(outside > 20, "shadow pixels " + outside);
  return outside + " shadow pixels";
});
test("shadows: rim light follows the light angle", "sh.glow", () => {
  const shape = raster.buffer(60, 60);
  raster.fillRect(shape, 10, 10, 40, 40, 80, 120, 200, 255);
  const left = shadows.rimLight(shape, { angle: 135, width: 4, opacity: 100, color: "#ff0000" });
  const right = shadows.rimLight(shape, { angle: 315, width: 4, opacity: 100, color: "#00ff00" });
  assert(left.data[raster.idx(left, 10, 30)] > 180, "left edge lit at 135");
  assert(right.data[raster.idx(right, 49, 30) + 1] > 180, "right edge lit at 315");
  return "directional rim ok";
});

/* ---------- svg ---------- */
test("svg: shapes parse to expected point counts", "shapes.vector", () => {
  eq(svg.parsePath(svg.polygon(50, 50, 40, 6, 0)).length, 6);
  eq(svg.parsePath(svg.star(50, 50, 40, 5, 0.45)).length, 10);
  assert(svg.parsePath(svg.blob(50, 50, 40, 4, 3)).length > 60);
  assert(svg.parsePath(svg.roundedRect(0, 0, 100, 50, 10)).length >= 8);
  return "ok";
});
test("svg: document is well formed", "shapes.svg", () => {
  const d = svg.doc(100, 100, svg.pathElement(svg.polygon(50, 50, 40, 3), "#fff"));
  assert(d.startsWith("<?xml"));
  assert(d.indexOf('xmlns="http://www.w3.org/2000/svg"') > 0);
  assert(d.trim().endsWith("</svg>"));
  return d.length + " bytes";
});

/* ---------- arabic ---------- */
test("arabic: kashida slots respect joining rules", "type.kashida", () => {
  const slots = arabic.kashidaSlots("السلام");
  assert(slots.length >= 2, "slots " + JSON.stringify(slots));
  eq(arabic.kashidaSlots("دار").length, 0, "right-joining letters take no kashida");
  return JSON.stringify(slots);
});
test("arabic: addKashidas inserts U+0640 only", "type.kashida", () => {
  const out = arabic.addKashidas("محمد", 2);
  assert(out.indexOf("\u0640") >= 0, "has kashida");
  eq(arabic.removeKashidas(out), "محمد");
  return out;
});
test("arabic: justify reaches the target width", "type.kashida", () => {
  const measure = s => [...s].reduce((n, c) => n + (c === "\u0640" ? 6 : 11), 0);
  const base = measure("بسم الله الرحمن الرحيم");
  const j = arabic.justifyKashida("بسم الله الرحمن الرحيم", 420, measure, { maxPerSlot: 4 });
  assert(j.added > 0, "kashidas added " + j.added);
  assert(j.achieved > base + 40, "grew from " + base + " to " + j.achieved);
  assert(j.achieved <= 420, "must not overshoot: " + j.achieved);
  return j.added + " kashidas -> " + Math.round(j.achieved) + "px";
});
test("arabic: bidi visual order keeps latin and digits", "type.rtl", () => {
  const vis = arabic.visual("مرحبا ABC 123", "rtl");
  assert(vis.indexOf("ABC") >= 0 && vis.indexOf("123") >= 0, vis);
  return vis;
});
test("arabic: analyze counts each script", "type.rtl", () => {
  const info = arabic.analyze("مرحبا Photoshop 2026");
  eq(info.arabic, 5);
  eq(info.latin, 9);
  eq(info.digits, 4);
  assert(info.mixed);
  return JSON.stringify(info);
});

/* ---------- typography ---------- */
test("typography: type scale", "type.fonts", () => {
  const scale = typography.typeScale(16, 1.25, 5);
  eq(scale.length, 5);
  assert(scale[1] > scale[0]);
  return scale.join(",");
});
test("typography: layout wraps inside max width", "type.rtl", () => {
  const measure = s => s.length * 10;
  const L = typography.layout("كلمة ".repeat(20), { maxWidth: 120, fontSize: 16 }, measure);
  assert(L.lines.length > 2, "lines " + L.lines.length);
  L.lines.forEach(l => assert(measure(l.text) <= 130, "line too wide: " + measure(l.text)));
  return L.lines.length + " lines";
});
test("typography: tracking warning for Arabic", "type.rtl", () => {
  const issues = typography.validate({ text: "مرحبا", tracking: 40, fontSize: 40 });
  assert(issues.length >= 1, "no warning");
  return issues.length + " issues";
});

/* ---------- color ---------- */
test("color: LUT identity", "color.controls", () => {
  const lut = grades.buildLUT({}).lut;
  [0, 64, 128, 200, 255].forEach(v => {
    const out = lut[v] * 255;
    assert(Math.abs(out - v) < 1.5, "v=" + v + " -> " + out.toFixed(2));
  });
  return "identity ok";
});
test("color: 23 looks give distinct results", "color.looks", () => {
  eq(grades.LOOKS.length, 23);
  const seen = new Set();
  grades.LOOKS.forEach(look => {
    const controls = Object.assign({}, look.c);
    const lut = grades.buildLUT(controls).lut;
    const px = new Uint8Array([120, 90, 60, 255]);
    grades.applyToBuffer(px, lut, controls);
    seen.add(px[0] + "," + px[1] + "," + px[2]);
  });
  assert(seen.size >= 18, "only " + seen.size + " distinct");
  return seen.size + "/23 distinct";
});
test("color: contrast ratio and WCAG verdict", "color.wcag", () => {
  const ratio = color.contrastRatio(color.hexToRgb("#000000"), color.hexToRgb("#ffffff"));
  assert(Math.abs(ratio - 21) < 0.1, "ratio " + ratio);
  assert(color.wcag(ratio, "normal").aaa);
  assert(!color.wcag(1.4, "normal").aa);
  return ratio.toFixed(2) + ":1";
});
test("color: visual separation score bounded", "color.vss", () => {
  const v = color.visualSeparation(color.hexToRgb("#112233"), color.hexToRgb("#445566"));
  assert(v.score >= 0 && v.score <= 100, "score " + v.score);
  assert(v.band);
  return v.score + "/100 (" + v.band + ")";
});
test("color: harmony hex values", "color.harmony", () => {
  const h = color.harmony("#3d7bff");
  assert(/^#[0-9a-f]{6}$/i.test(h.base));
  eq(h.complementary.length, 2);
  return h.complementary.join(",");
});
test("color: dominant colours of a two-tone buffer", "color.match", () => {
  const w = 20, h = 20, data = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4;
    const red = x < 10;
    data[i] = red ? 220 : 20; data[i + 1] = 30; data[i + 2] = red ? 30 : 200; data[i + 3] = 255;
  }
  const pal = color.dominantColors(data, w, h, 3);
  assert(pal.length >= 2, "palette " + pal.length);
  return pal.map(p => p.hex).join(",");
});

/* ---------- batch ---------- */
test("batch: collision policies", "batch.collision", () => {
  eq(batch.resolveName(["a.png"], "a.png", "rename").name, "a-1.png");
  eq(batch.resolveName(["a.png"], "a.png", "skip").action, "skip");
  eq(batch.resolveName(["a.png"], "a.png", "overwrite").action, "overwrite");
  eq(batch.resolveName([], "a.png", "rename").action, "use");
  return "3 policies";
});
testAsync("batch: pause and resume", "batch.queue", async () => {
  const q = batch.createQueue({});
  const ran = [];
  for (let i = 0; i < 6; i++) q.add({ name: "job-" + i, run: async () => { ran.push(i); await new Promise(r => setTimeout(r, 5)); } });
  q.start();
  await new Promise(r => setTimeout(r, 8));
  q.pause();
  const pausedAt = ran.length;
  await new Promise(r => setTimeout(r, 20));
  q.resume();
  await new Promise(resolve => { const stop = q.on(t => { if (t === "done") { stop(); resolve(); } }); });
  eq(ran.length, 6, "all jobs ran after resume");
  assert(pausedAt < 6, "paused mid flight (" + pausedAt + ")");
  eq(q.snapshot().status, "done");
  return "paused at " + pausedAt + ", finished 6";
});
testAsync("batch: failed job retried then done", "batch.queue", async () => {
  const q = batch.createQueue({});
  let attempts = 0;
  q.add({ name: "flaky", run: async () => { attempts++; if (attempts < 2) throw new Error("boom"); } });
  q.state.jobs[0].maxAttempts = 3;
  q.start();
  await new Promise(resolve => { const stop = q.on(t => { if (t === "done") { stop(); resolve(); } }); });
  eq(attempts, 2, "retried once");
  eq(q.snapshot().jobs[0].status, "done");
  return "retry ok after " + attempts + " attempts";
});
testAsync("batch: stress 500 jobs", "batch.stress", async () => {
  const res = await batch.stressTest(500);
  assert(res.ms < 5000, "took " + res.ms + "ms");
  eq(res.snapshot.done, 500);
  return "500 jobs in " + res.ms + "ms (" + res.perJob + "ms/job)";
});

/* ---------- export ---------- */
test("export: preset table", "exp.presets", () => {
  assert(exporter.PRESETS.length >= 12);
  exporter.PRESETS.forEach(p => {
    assert(p.width > 0 && p.height > 0, p.id);
    assert(p.dpi >= 72, p.id);
  });
  return exporter.PRESETS.length + " presets";
});
test("export: filename pattern", "exp.naming", () => {
  eq(exporter.filename("{name}-{w}x{h}", { name: "artisan", w: 1080, h: 1080 }), "artisan-1080x1080");
  return "ok";
});
test("export: cover resize fills the frame", "exp.formats", () => {
  const b = raster.buffer(400, 200);
  raster.fillRect(b, 0, 0, 400, 200, 10, 20, 30, 255);
  const out = exporter.resize(b, 200, 200, "cover");
  eq(out.w, 200); eq(out.h, 200);
  eq(out.data[raster.idx(out, 100, 100) + 3], 255, "centre filled");
  return "200x200 cover";
});
testAsync("export: png encode", "exp.formats", async () => {
  const b = raster.buffer(32, 32);
  raster.clear(b, 200, 100, 50, 255);
  const enc = await exporter.encode(b, "png", {});
  assert(enc.bytes && enc.bytes.length > 100, "bytes " + (enc.bytes && enc.bytes.length));
  eq(enc.mime, "image/png");
  eq(enc.encoder, "artisan");
  return enc.bytes.length + " bytes";
});
testAsync("export: missing jpeg encoder is reported", "exp.formats", async () => {
  const enc = await exporter.encode(raster.buffer(8, 8), "jpg", {});
  assert(enc.error || enc.bytes, "must encode or explain");
  return enc.error ? "explained, not faked" : "encoded by " + enc.encoder;
});

/* ---------- assistant ---------- */
test("assistant: parses a mixed command", "asst.parse", () => {
  const plan = assistant.parse("ظل ناعم وحبيبات 40 وقاعدة ذهبية");
  eq(plan.steps.length, 3);
  eq(plan.steps[0].module, "shadows");
  eq(plan.steps[1].args.intensity, 40, "number applied");
  return plan.steps.map(s => s.id).join(",");
});
test("assistant: unknown sentence yields no plan", "asst.parse", () => {
  const plan = assistant.parse("اكتب لي قصيدة عن القمر");
  eq(plan.steps.length, 0);
  eq(plan.understood, false);
  return "understood=false";
});
testAsync("assistant: stops on a failing step", "asst.approve", async () => {
  const plan = assistant.parse("ظل ناعم وحبيبات");
  const res = await assistant.execute(plan, async step => {
    if (step.module === "textures") throw new Error("fail here");
    return "ok";
  }, {});
  eq(res.ok, false);
  eq(res.ran.length, 2);
  return "stopped at " + res.failed;
});

/* ---------- workflow ---------- */
testAsync("workflow: runs steps in order", "wf.steps", async () => {
  const wf = workflow.create("test", workflow.TEMPLATES[0].steps);
  const order = [];
  const res = await workflow.run(wf, async s => { order.push(s.module); return true; }, {}, () => {});
  assert(res.ok);
  eq(order.length, wf.steps.length);
  eq(order[0], "composition");
  return order.join(" -> ");
});
test("workflow: json round trip", "wf.save", () => {
  const wf = workflow.create("roundtrip", workflow.TEMPLATES[2].steps);
  const back = workflow.fromJson(workflow.toJson(wf));
  eq(back.name, "roundtrip");
  eq(back.steps.length, wf.steps.length);
  return "ok";
});
test("workflow: invalid json rejected", "wf.save", () => {
  let threw = false;
  try { workflow.fromJson('{"nope":1}'); } catch (e) { threw = true; }
  assert(threw);
  return "rejected";
});

/* ---------- qc ---------- */
test("qc: low resolution flagged", "qc.checks", () => {
  const rep = qc.run({ width: 2000, height: 2000, resolution: 72 }, { layers: [{ name: "a" }] });
  assert(rep.results.some(r => r.id === "resolution" && r.level !== "pass"), "not flagged");
  return rep.verdict;
});
test("qc: contrast failure", "qc.contrast", () => {
  const rep = qc.run({ width: 1080, height: 1080, resolution: 72 }, {
    layers: [{ name: "خلفية" }], textColor: "#222222", bgColor: "#1b1b1b", textSize: 14
  });
  const c = rep.results.find(r => r.id === "contrast");
  eq(c.level, "fail");
  return c.value.toFixed(2) + ":1";
});
test("qc: unnamed layers warned", "qc.checks", () => {
  const r = qc.checkLayers({}, [{ name: "Layer 1" }, { name: "Layer 2" }, { name: "Logo" }]);
  eq(r.level, "warn");
  return r.ar;
});
test("qc: markdown report", "qc.report", () => {
  const rep = qc.run({ width: 1600, height: 1200, resolution: 300 }, { layers: [{ name: "a" }] });
  assert(qc.toMarkdown(rep).indexOf("|") === 0);
  return qc.toMarkdown(rep).split("\n").length + " lines";
});

/* ---------- storage ---------- */
testAsync("storage: round trip", "set.storage", async () => {
  storage.resetForTests();
  await storage.set("settings", { theme: "dark" });
  eq((await storage.get("settings")).theme, "dark");
  assert((await storage.keys()).indexOf("settings") >= 0);
  return "ok";
});
testAsync("storage: backup and restore", "set.storage", async () => {
  storage.resetForTests();
  await storage.set("a", 1);
  await storage.set("b", { x: 2 });
  const backup = await storage.exportAll();
  storage.resetForTests();
  const res = await storage.importAll(backup);
  eq(res.written, 2);
  eq(await storage.get("a"), 1);
  return res.written + " records";
});
test("storage: v0 migrates to v1", "set.migrate", () => {
  eq(storage.migrate({ version: 0, data: { theme: "light" } }).settings.theme, "light");
  return "v0 -> v1";
});

/* ---------- simulator ---------- */
test("simulator: document lifecycle", "lim.psd", () => {
  simulator.reset();
  const doc = simulator.createDocument({ width: 200, height: 120, name: "test" });
  eq(doc.width, 200);
  eq(doc.layerCount, 1);
  const b = raster.buffer(60, 40);
  raster.fillRect(b, 0, 0, 60, 40, 255, 0, 0, 255);
  assert(simulator.createPixelLayer(b, { name: "shape" }).id);
  eq(simulator.listLayers().length, 2);
  const res = simulator.applyToActiveLayer(buf => {
    for (let i = 0; i < buf.data.length; i += 4) { buf.data[i] = 0; buf.data[i + 1] = 255; }
    return buf;
  });
  assert(res.ok);
  eq(simulator.composite().w, 200);
  return "layers=" + simulator.listLayers().length;
});
test("simulator: text layer keeps direction", "type.write", () => {
  simulator.reset();
  simulator.createDocument({ width: 400, height: 200 });
  const t = simulator.createTextLayer({ text: "مرحبا", font: "Cairo", size: 40, direction: "rtl", align: "right" });
  eq(simulator.findLayer(t.id).text.direction, "rtl");
  return "rtl recorded";
});

/* ---------- core ---------- */
test("errors: typed error carries a code", "core", () => {
  try { errors.fail(errors.CODES.NO_DOCUMENT, "لا يوجد مستند"); }
  catch (e) {
    eq(e.code, "artisan/no-document");
    eq(errors.userMessage(e), "لا يوجد مستند");
  }
  return "ok";
});
test("store: subscribe fires once per change", "core", () => {
  const s = store.create({ a: 1 });
  let hits = 0;
  s.subscribe("a", () => hits++);
  s.set("a", 2);
  s.set("a", 2);
  eq(hits, 1);
  return "hits=" + hits;
});
test("i18n: locales share the same keys", "set.lang", () => {
  const all = i18n.all();
  const ar = Object.keys(all.ar).sort(), en = Object.keys(all.en).sort();
  eq(ar.length, en.length, "key count");
  ar.forEach((k, i) => eq(k, en[i], "key " + k));
  return ar.length + " keys";
});
test("log: ring and export", "core", () => {
  log.clear();
  log.info("test", "hello");
  eq(log.recent(5).length, 1);
  assert(log.export().indexOf("hello") >= 0);
  return "ok";
});
test("registry: matrix covers every module", "core", () => {
  const all = registry.all();
  assert(all.length >= 60, "features " + all.length);
  assert(registry.counts().blocked >= 1, "blocked features must be declared");
  const modules = new Set(all.map(f => f.module));
  ["dashboard", "assets", "brush", "shapes", "textures", "color", "shadows", "typography",
    "retouch", "composition", "mockups", "batch", "export", "assistant", "workflow", "qc", "settings"]
    .forEach(m => assert(modules.has(m), "module missing from matrix: " + m));
  all.forEach(f => assert(f.test && f.test.length > 8, "test guide missing for " + f.id));
  return all.length + " features " + JSON.stringify(registry.counts());
});
test("registry: statuses are valid", "core", () => {
  registry.all().forEach(f => assert(registry.STATUS.indexOf(f.status) >= 0, f.id + " -> " + f.status));
  return "ok";
});


/* ---------- packaging, manifest and offline audit (final directive §5, §8, §9) ---------- */
test("manifest: v4 panel manifest with DOM apiVersion 2, no network permission", "set.offline", () => {
  const raw = fs.readFileSync(path.join(__dirname, "..", "manifest.json"), "utf8");
  const m = JSON.parse(raw);
  eq(m.manifestVersion, 4);
  eq(m.host.app, "PS");
  assert(m.host.data && m.host.data.apiVersion === 2, "apiVersion 2 is required for the DOM API the panel uses");
  eq(m.host.minVersion, "23.0.0");
  assert(Array.isArray(m.entrypoints) && m.entrypoints.length === 1, "one panel entrypoint");
  eq(m.entrypoints[0].type, "panel");
  assert(m.entrypoints[0].id, "entrypoint id missing");
  assert(m.entrypoints[0].icons.length >= 2, "panel icons missing");
  const perms = m.requiredPermissions || {};
  assert(!perms.network, "network permission must never be requested");
  assert(!perms.webview, "webview permission not used");
  assert(!perms.launchProcess, "launchProcess is a manifest v5 permission");
  m.entrypoints[0].icons.forEach(icon => {
    assert(fs.existsSync(path.join(__dirname, "..", icon.path)), "icon file missing: " + icon.path);
  });
  return "v" + m.version + ", manifest v4, apiVersion 2";
});test("index.html: every referenced script exists on disk", "core", () => {
  const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
  const srcs = [...html.matchAll(/<script src="([^"]+)"/g)].map(m => m[1]);
  assert(srcs.length > 30, "scripts " + srcs.length);
  srcs.forEach(src => assert(fs.existsSync(path.join(__dirname, "..", src)), "missing script: " + src));
  const styles = [...html.matchAll(/<link rel="stylesheet" href="([^"]+)"/g)].map(m => m[1]);
  styles.forEach(href => assert(fs.existsSync(path.join(__dirname, "..", href)), "missing style: " + href));
  return srcs.length + " scripts, " + styles.length + " stylesheets";
});
test("modules: every module file registers one unique id", "core", () => {
  const dir = path.join(__dirname, "..", "src", "modules");
  const files = fs.readdirSync(dir).filter(f => f.endsWith(".js"));
  const ids = new Set();
  files.forEach(file => {
    const code = fs.readFileSync(path.join(dir, file), "utf8");
    const matches = [...code.matchAll(/A\.modules\.register\(\{\s*id:\s*"([^"]+)"/g)].map(m => m[1]);
    eq(matches.length, 1, file + " registers " + matches.length + " modules");
    assert(!ids.has(matches[0]), "duplicate module id " + matches[0]);
    ids.add(matches[0]);
  });
  assert(ids.size >= 17, "only " + ids.size + " modules");
  return ids.size + " modules";
});
test("offline: no network APIs anywhere in the source", "set.offline", () => {
  const roots = ["src", "index.html", "styles", "manifest.json"];
  const banned = [
    { re: /\bfetch\s*\(/g, name: "fetch(" },
    { re: /XMLHttpRequest/g, name: "XMLHttpRequest" },
    { re: /new\s+WebSocket/g, name: "WebSocket" },
    { re: /importScripts\s*\(/g, name: "importScripts" },
    { re: /https?:\/\/(?!www\.w3\.org)[a-z0-9.-]+/gi, name: "remote URL" },
    { re: /navigator\.sendBeacon/g, name: "sendBeacon" }
  ];
  const hits = [];
  function walk(target) {
    const full = path.join(__dirname, "..", target);
    const stat = fs.statSync(full);
    if (stat.isDirectory()) { fs.readdirSync(full).forEach(f => walk(path.join(target, f))); return; }
    if (!/\.(js|html|css|json)$/.test(full)) return;
    const code = fs.readFileSync(full, "utf8");
    banned.forEach(b => {
      const m = code.match(b.re);
      if (!m) return;
      /* the developer profile link is opened by the user through the host shell,
         never requested by the panel, so it is the one allowed URL literal */
      /* data files and the developer page hold link literals the user opens
         themselves through the host shell; nothing in them is ever requested */
      const dataOnly = b.name === "remote URL" &&
        (/^src\/data\//.test(target) || target === "src/modules/developer.js" ||
         target === "src/modules/keywords.js" || target === "src/modules/resources.js" ||
         target === "src/modules/help.js");
      if (dataOnly) return;
      const allowed = m.filter(u => /^https:\/\/github\.com\/?$/.test(u));
      if (m.length > allowed.length) hits.push(target + " -> " + b.name + " x" + (m.length - allowed.length));
    });
  }
  roots.forEach(walk);
  assert(hits.length === 0, "network usage found: " + hits.join("; "));
  return "no fetch/XHR/WebSocket/remote URL in src, styles or manifest";
});
test("capabilities: report covers every module with a valid status", "core", () => {
  const caps = req("core/capabilities.js");
  const rep = caps.report();
  eq(rep.modules.length, Object.keys(caps.MODULES).length);
  const valid = Object.keys(caps.STATUS).map(k => caps.STATUS[k]);
  rep.modules.forEach(m => assert(valid.indexOf(m.status) >= 0, m.module + " -> " + m.status));
  const md = caps.markdown(rep);
  assert(md.indexOf("مصفوفة التوافق") >= 0);
  assert(md.indexOf("القدرات المكتشفة") >= 0);
  return rep.host + ": " + JSON.stringify(rep.counts);
});
test("capabilities: a missing capability downgrades only that module", "core", () => {
  const caps = req("core/capabilities.js");
  const fake = JSON.parse(JSON.stringify(caps.detect()));
  fake.caps.TEXT_LAYERS = false;
  const typography = caps.evaluate("typography", fake);
  const dashboard = caps.evaluate("dashboard", fake);
  assert(typography.status !== caps.STATUS.FULL, "typography should degrade");
  eq(dashboard.status, caps.STATUS.FULL, "unrelated module must stay full");
  return "typography=" + typography.status + ", dashboard=" + dashboard.status;
});
test("sandbox: a failing module is contained and recorded", "core", () => {
  const sandbox = req("core/sandbox.js");
  sandbox.reset();
  const bad = sandbox.run("broken", () => { throw new Error("boom"); });
  const good = sandbox.run("fine", () => 42);
  eq(bad.ok, false);
  eq(good.ok, true);
  eq(sandbox.status("broken").failures, 1);
  eq(sandbox.isHealthy("fine"), true);
  eq(sandbox.isHealthy("broken"), false);
  return "failure isolated";
});
/* ---------- v1.1.x: library data, engines, bulk service, brand marks ---------- */
test("brush library: 90 presets across 10 categories with usable parameters", "brush.library", () => {
  const lib = req("data/brushes.js");
  eq(lib.count, 90, "brush count");
  eq(lib.CATEGORIES.length, 10, "category count");
  const ids = new Set(lib.all().map(p => p.id));
  eq(ids.size, 90, "unique ids");
  lib.all().forEach(p => {
    assert(p.name && p.category, "preset without name/category");
    assert(p.hardness >= 0 && p.hardness <= 1, "hardness out of range: " + p.id);
    assert(p.flow > 0 && p.flow <= 100, "flow out of range: " + p.id);
    assert(p.spacing > 0 && p.spacing <= 4, "spacing out of range: " + p.id);
  });
  eq(lib.byCategory("inking").length, 9, "inking category size");
  assert(lib.search("حبر").length > 0, "arabic search finds nothing");
  return lib.count + " presets, " + lib.CATEGORIES.length + " categories";
});

test("keyword library: 300 phrases in 15 categories, all unique", "kw.library", () => {
  const kw = req("data/keywords.js");
  eq(kw.categories.length, 15, "category count");
  const all = [];
  kw.categories.forEach(c => { eq(c.phrases.length, 20, "phrases in " + c.id); c.phrases.forEach(p => all.push(p.text)); });
  eq(all.length, 300, "phrase total");
  eq(new Set(all).size, 300, "unique phrases");
  return all.length + " phrases";
});

test("resource desk: 30 curated entries, https only, unique urls", "res.directory", () => {
  const res = req("data/resources.js");
  eq(res.items.length, 30, "resource count");
  const urls = new Set(res.items.map(i => i.url));
  eq(urls.size, 30, "unique urls");
  res.items.forEach(i => {
    assert(/^https:\/\//.test(i.url), "non-https url: " + i.id);
    assert(i.desc && i.desc.length > 10, "missing arabic description: " + i.id);
  });
  return res.items.length + " resources";
});

test("theme presets: 12 directions with accent, type and rationale", "themes.presets", () => {
  const t = req("data/themePresets.js");
  eq(t.count, 12, "theme count");
  t.all().forEach(x => {
    assert(/^#[0-9a-f]{6}$/i.test(x.accent), "bad accent: " + x.id);
    assert(x.theme === "light" || x.theme === "dark", "bad theme mode: " + x.id);
    assert(x.why && x.uses && x.uses.length, "missing rationale: " + x.id);
  });
  return t.count + " directions";
});

test("harmony engine: role counts, locks and contrast are real", "harm.palette", () => {
  const H = req("graphics/harmony.js");
  [3, 4, 5, 6].forEach(n => eq(H.palette({ count: n }).colors.length, n, "colors for " + n));
  const locked = H.palette({ base: "#2f6f6b", count: 5, locks: { primary: "#ff0000" } });
  const primary = locked.colors.filter(c => c.role === "primary")[0];
  eq(primary.hex.toLowerCase(), "#ff0000", "lock ignored");
  assert(primary.locked === true, "lock flag missing");
  locked.contrast.forEach(p => assert(p.ratio > 1 && p.ratio <= 21, "bad contrast ratio"));
  const sc = H.scale("#2f6f6b", 9);
  eq(sc.tints.length, 9, "tint steps");
  assert(sc.shades[8] !== sc.tints[8], "shades and tints identical");
  return "4 role counts, locks honoured, contrast computed";
});

test("grid engine: every system builds lines inside the canvas", "grid.systems", () => {
  const G = req("graphics/grid.js");
  G.SYSTEMS.forEach(s => {
    const r = G.build({ system: s.id, width: 1000, height: 1000 });
    assert(r.lines.length > 0, "no lines for " + s.id);
    r.lines.forEach(l => {
      assert(l.length === 4, "bad line shape in " + s.id);
      assert(l.every(v => typeof v === "number" && isFinite(v)), "non-finite coordinate in " + s.id);
    });
    if (["diagonal", "isometric"].indexOf(s.id) < 0) assert(G.guideList(r).length > 0, "no guides for " + s.id);
  });
  eq(G.SYSTEMS.length, 14, "system count");
  return G.SYSTEMS.length + " systems build";
});

test("bulk service: csv, validation, naming and report", "bulk.csv", () => {
  const B = req("services/bulk.js");
  const parsed = B.parseCsv(B.SAMPLE);
  eq(parsed.count, 2, "sample rows");
  eq(parsed.headers.join(","), "name,title,achievement,date,id", "headers");
  const quoted = B.parseCsv('name,note\n"سارة, أحمد","سطر, بفاصلة"\n');
  eq(quoted.rows[0].name, "سارة, أحمد", "quoted comma");
  const bad = B.validate([{ name: "", id: "1" }, { name: "س", id: "2" }, { name: "ص", id: "2" }], { required: ["name"], uniqueBy: "id" });
  eq(bad.valid.length, 1, "validation accepted bad rows");
  eq(bad.invalid, 2, "validation missed bad rows");
  eq(B.fileName("{name}-{id}", { name: "سارة أحمد", id: "S 1" }, 0), "سارة-أحمد-S-1", "file name pattern");
  const jobs = B.plan([{ name: "a" }, { name: "a" }], { pattern: "{name}" });
  assert(jobs[0].name !== jobs[1].name, "duplicate file names");
  return "parse, validate, name, plan";
});

test("brand marks: plugin logo and snake are self-contained svg", "dev.logo", () => {
  const src = fs.readFileSync(path.join(__dirname, "..", "src/components/brand.js"), "utf8");
  assert(/function logo/.test(src) && /function anaconda/.test(src), "brand functions missing");
  const svg = fs.readFileSync(path.join(__dirname, "..", "assets/logo.svg"), "utf8");
  const snake = fs.readFileSync(path.join(__dirname, "..", "assets/anaconda.svg"), "utf8");
  [svg, snake].forEach(s => {
    assert(s.indexOf("<svg") === 0 || s.indexOf("<svg") === 1, "not an svg file");
    assert(/viewBox="0 0 100 100"/.test(s), "missing viewBox");
    assert(((s.match(/<path/g) || []).length + (s.match(/<rect/g) || []).length) >= 2, "too few shapes");
  });
  assert(/<linearGradient/.test(svg), "logo gradient missing");
  return "logo + anaconda svg";
});

test("modules: every registered module has a capability entry and features", "core.registry", () => {
  const caps = req("core/capabilities.js");
  const reg = req("core/registry.js");
  const mods = ["resources", "keywords", "harmony", "grid", "themes", "bulk", "developer", "help"];
  mods.forEach(m => {
    const ev = caps.evaluate(m, { host: "browser", verified: true, caps: { LOCAL_STORAGE: true, CANVAS: true, GUIDES: true, FILE_SYSTEM: true } });
    assert(ev.note !== "وحدة غير مسجّلة", "no capability entry for " + m);
    assert(reg.byModule(m).length > 0, "no registry features for " + m);
  });
  assert(reg.all().length >= 90, "registry shrank: " + reg.all().length);
  return mods.length + " modules registered, " + reg.all().length + " features";
});



test("developer avatar: shipped locally as a real jpeg, no network path", "dev.avatar", () => {
  const file = path.join(__dirname, "..", "assets/avatar.jpg");
  const buf = fs.readFileSync(file);
  eq(buf[0], 0xFF, "not a jpeg"); eq(buf[1], 0xD8, "not a jpeg");
  assert(buf.length > 5000, "avatar too small: " + buf.length);
  let w = 0, h = 0, i = 2;
  while (i < buf.length - 9) {
    if (buf[i] !== 0xFF) { i++; continue; }
    const m = buf[i + 1];
    if (m >= 0xC0 && m <= 0xC3) { h = buf.readUInt16BE(i + 5); w = buf.readUInt16BE(i + 7); break; }
    i += 2 + buf.readUInt16BE(i + 2);
  }
  eq(w, 400, "avatar width"); eq(h, 400, "avatar height");
  const dev = fs.readFileSync(path.join(__dirname, "..", "src/modules/developer.js"), "utf8");
  assert(dev.indexOf('src: "assets/avatar.jpg"') > 0, "card does not use the local avatar");
  assert(!/https?:\/\/[^"']+\.(png|jpg)/.test(dev), "avatar loaded from the network");
  return w + "x" + h + " jpeg, local path";
});


test("3d snake: rendered pngs shipped with alpha and used in the ui", "dev.logo", () => {
  const png = f => fs.readFileSync(path.join(__dirname, "..", "assets", f));
  const isPng = b => b[0] === 0x89 && b.toString("ascii", 1, 4) === "PNG";
  const size = b => ({ w: b.readUInt32BE(16), h: b.readUInt32BE(20), colorType: b[25] });
  const full = png("anaconda-3d.png"), head = png("anaconda-3d-head.png");
  assert(isPng(full) && isPng(head), "snake renders must be png");
  const f = size(full), h = size(head);
  eq(f.w, 1024, "full render width"); eq(f.h, 1024, "full render height");
  eq(h.w, 512, "head render width");
  assert(f.colorType === 6 && h.colorType === 6, "renders must carry an alpha channel");
  assert(full.length > 100000 && head.length > 50000, "renders look empty");
  const dev = fs.readFileSync(path.join(__dirname, "..", "src/modules/developer.js"), "utf8");
  const help = fs.readFileSync(path.join(__dirname, "..", "src/modules/help.js"), "utf8");
  assert(dev.indexOf('src: "assets/anaconda-3d-head.png"') > 0, "developer card does not use the 3d snake");
  assert(help.indexOf('src: "assets/anaconda-3d-head.png"') > 0, "help page does not use the 3d snake");
  const icon = fs.readFileSync(path.join(__dirname, "..", "icons/dark.png"));
  assert(isPng(icon), "panel icon is not a png");
  const i = size(icon);
  eq(i.w, 24, "panel icon 1x width");
  assert(i.colorType === 6, "panel icon needs alpha");
  const icon2 = fs.readFileSync(path.join(__dirname, "..", "icons", "dark@2x.png"));
  eq(size(icon2).w, 48, "panel icon 2x width");
  const mf = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "manifest.json"), "utf8"));
  mf.icons.concat(mf.entrypoints[0].icons || []).forEach(ic => {
    eq(ic.width, 24, "declared icon width must match the 1x file");
    assert(Array.isArray(ic.scale) && ic.scale.indexOf(2) >= 0, "icon must declare a 2x scale");
    assert(fs.existsSync(path.join(__dirname, "..", ic.path.replace(/\.png$/, "@2x.png"))),
      "missing @2x file for " + ic.path);
  });
  return "1024 + 512 alpha renders, 24/48px icon pair";
});


test("photoshop: document ops are queued, so an insert cannot race the document", "core", async () => {
  const ps = req("services/photoshop.js");
  ps.init({ force: "simulator" });
  const raster = req("graphics/raster.js");
  const buf = raster.buffer(64, 64);
  /* exactly what the modules do: create a document and insert without awaiting */
  ps.createDocument({ width: 800, height: 600, name: "queue-test" });
  ps.createPixelLayer(buf, { name: "queued layer" });
  const now = ps.getDocument();
  const landed = now ? now.layers.map(l => l.name) : [];
  assert(landed.indexOf("queued layer") < 0, "the insert must not land before the document op finishes");
  await new Promise(r => setTimeout(r, 60));
  const doc = ps.getDocument();
  assert(doc && doc.name === "queue-test", "the document created by the queue is missing");
  assert(doc.layers.some(l => l.name === "queued layer"), "the layer insert did not land after the document");
  return "insert ordered after create, " + doc.layers.length + " layers";
});

/* ---------- appearance and developer contact (v1.0.2) ---------- */
test("themes: five surfaces and four accents are defined", "core", () => {
  const css = fs.readFileSync(path.join(__dirname, "..", "styles", "themes.css"), "utf8");
  const themes = ["midnight", "graphite", "nord", "light", "sand"];
  themes.forEach(id => assert(css.indexOf('[data-theme="' + id + '"]') >= 0, "theme missing: " + id));
  const accents = ["blue", "violet", "teal", "amber"];
  accents.forEach(id => assert(css.indexOf('[data-accent="' + id + '"]') >= 0, "accent missing: " + id));
  const required = ["--bg-0", "--bg-1", "--bg-2", "--bg-3", "--bg-4", "--line", "--line-strong",
    "--tx-0", "--tx-1", "--tx-2", "--tx-3", "--ac-1", "--ac-2", "--hdr-grad"];
  themes.forEach(id => {
    const start = css.indexOf('[data-theme="' + id + '"]');
    const block = css.slice(start, css.indexOf("}", start));
    required.forEach(tok => assert(block.indexOf(tok) >= 0, id + " missing " + tok));
  });
  return themes.length + " themes, " + accents.length + " accents";
});
test("themes: base.css no longer duplicates theme tokens", "core", () => {
  const base = fs.readFileSync(path.join(__dirname, "..", "styles", "base.css"), "utf8");
  eq(base.indexOf('[data-theme="light"]'), -1, "base.css should not duplicate theme tokens");
  const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
  assert(html.indexOf("styles/themes.css") >= 0, "themes.css must be linked");
  return "single source of truth";
});
test("contact: developer card carries the owner's real contact links", "core", () => {
  const dev = fs.readFileSync(path.join(__dirname, "..", "src", "modules", "developer.js"), "utf8");
  const expected = [
    "https://wa.me/201023089272", "https://wa.me/201141345223",
    "https://instagram.com/kl0l69", "https://t.me/nllo7",
    "mailto:ayrn194@gmail.com", "https://github.com/kl0l69"
  ];
  expected.forEach(u => assert(dev.indexOf(u) >= 0, "missing contact link: " + u));
  assert(dev.indexOf("+201023089272") >= 0 && dev.indexOf("+201141345223") >= 0, "phone numbers missing");
  assert(dev.indexOf("ayrn194@gmail.com") >= 0, "email missing");
  assert(!/\bfetch\s*\(|XMLHttpRequest/.test(dev), "contact card must not call the network");
  return expected.length + " links, opened by the host shell only";
});

test("help: suggestion form opens whatsapp, telegram or email with the note prefilled", "help.feedback", () => {
  const help = fs.readFileSync(path.join(__dirname, "..", "src", "modules", "help.js"), "utf8");
  assert(help.indexOf('"https://wa.me/201023089272?text="') >= 0, "whatsapp target missing");
  assert(help.indexOf('"https://t.me/nllo7?text="') >= 0, "telegram target missing");
  assert(help.indexOf('"mailto:ayrn194@gmail.com?subject="') >= 0, "mail target missing");
  assert(help.indexOf("encodeURIComponent(body)") >= 0, "note is not url-encoded");
  assert(help.indexOf("ctx.openExternal(url)") >= 0, "form does not open the host shell");
  assert(!/\bfetch\s*\(|XMLHttpRequest/.test(help), "form must not post anywhere itself");
  const body = "سطر أول\nسطر ثانٍ & ?";
  const url = "https://wa.me/201023089272?text=" + encodeURIComponent(body);
  assert(url.indexOf("\n") < 0 && url.indexOf("%0A") > 0, "newlines not encoded");
  return "3 channels, prefilled and encoded";
});
test("version: manifest, package, panel and status bar agree", "core", () => {
  const man = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "manifest.json"), "utf8"));
  const pkg = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "package.json"), "utf8"));
  const app = fs.readFileSync(path.join(__dirname, "..", "src", "app.js"), "utf8");
  const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
  eq(man.version, pkg.version, "manifest vs package");
  assert(app.indexOf('A.VERSION = "' + pkg.version + '"') >= 0, "app version literal");
  assert(html.indexOf("v" + pkg.version) >= 0, "status bar version");
  return "v" + pkg.version + " everywhere";
});

/* ---------- report ---------- */

(async () => {
  for (const t of queue) {
    try {
      const detail = await t.fn();
      results.push({ name: t.name, ok: true, detail: detail === undefined ? "" : String(detail), feature: t.feature });
    } catch (err) {
      results.push({ name: t.name, ok: false, detail: String(err && err.message || err), feature: t.feature });
    }
  }
  /* meta-test: it reads every other result, so it has to run after the queue,
     never inside it - otherwise a feature whose test sits later in the file
     looks unsupported and the suite reports a false failure */
  try {
    const coveredSet = new Set(results.filter(r => r.ok && r.feature).map(r => r.feature));
    const claimed = registry.all().filter(f => f.status === "tested");
    const unsupported = claimed.filter(f => !coveredSet.has(f.id) && !coveredSet.has(f.module));
    if (unsupported.length) throw new Error("claimed tested without a test: " + unsupported.map(f => f.id).join(","));
    results.push({ name: "registry: tested features are backed by a passing test", ok: true,
      detail: claimed.length + " features marked tested, all covered", feature: "core" });
  } catch (err) {
    results.push({ name: "registry: tested features are backed by a passing test", ok: false,
      detail: String(err && err.message || err), feature: "core" });
  }
  const asJson = process.argv.indexOf("--json") >= 0;
  const passed = results.filter(r => r.ok).length;
  const failed = results.length - passed;
  if (!asJson) {
    console.log("ARTISAN — test run\n");
    results.forEach(r => console.log((r.ok ? "  PASS  " : "  FAIL  ") + r.name + "  ·  " + r.detail));
    console.log("\n" + passed + " passed, " + failed + " failed, " + results.length + " total");
  }
  const covered = [...new Set(results.filter(r => r.ok && r.feature).map(r => r.feature))];
  const report = {
    at: new Date().toISOString(), node: process.version, platform: process.platform,
    total: results.length, passed, failed, coveredFeatures: covered, results
  };
  fs.writeFileSync(path.join(__dirname, "last-report.json"), JSON.stringify(report, null, 2));
  if (asJson) console.log(JSON.stringify(report, null, 2));
  process.exit(failed ? 1 : 0);
})();
