#!/usr/bin/env node
/* Loads every registered module in a real headless browser and fails if any
   module throws at mount. A module that throws is a dead screen, whatever the
   unit tests say. Run: node scripts/smoke.js [path-to-index.html] */
const { execFileSync } = require("child_process");
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const index = process.argv[2] ? path.resolve(process.argv[2]) : path.join(root, "index.html");
const chrome = process.env.CHROME || "google-chrome";
const modDir = path.join(root, "src/modules");
const ids = fs.readdirSync(modDir).filter(f => f.endsWith(".js")).flatMap(f =>
  [...fs.readFileSync(path.join(modDir, f), "utf8").matchAll(/register\(\{\s*id:\s*"([\w-]+)"/g)].map(m => m[1]));
const list = [...new Set(ids.concat(["resources", "keywords", "harmony", "grid", "themes", "bulk", "developer", "help"]))];

const bad = [];
for (const id of list) {
  let dom = "";
  try {
    dom = execFileSync(chrome, ["--headless=new", "--disable-gpu", "--no-sandbox", "--virtual-time-budget=2500",
      "--dump-dom", "file://" + index + "#" + id], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], timeout: 40000 });
  } catch (e) { dom = String(e.stdout || ""); }
  const errs = [];
  if (dom.includes("تعذّر تحميل الوحدة")) errs.push("module failed to load");
  ["is not a function", "is not defined", "Cannot read propert", "undefined is not"].forEach(s => { if (dom.includes(s)) errs.push(s); });
  if (!dom.includes("page__title")) errs.push("no page header rendered");
  if (errs.length) bad.push(id + ": " + errs.join(", "));
  process.stdout.write((errs.length ? "FAIL " : "ok   ") + id + (errs.length ? " — " + errs.join(", ") : "") + "\n");
}
console.log("\n" + (list.length - bad.length) + "/" + list.length + " modules render cleanly");
if (bad.length) { console.error("failing modules:\n" + bad.join("\n")); process.exit(1); }
