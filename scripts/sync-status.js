#!/usr/bin/env node
/* Promote a feature from "implemented" to "tested" only when a passing test in
   tests/last-report.json names it. Never the other way round: a feature whose
   test disappeared goes back to "implemented". */
"use strict";
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const reportPath = path.join(root, "tests", "last-report.json");
const registryPath = path.join(root, "src", "core", "registry.js");

if (!fs.existsSync(reportPath)) {
  console.error("run node tests/run.js first");
  process.exit(1);
}
const report = JSON.parse(fs.readFileSync(reportPath, "utf8"));
if (report.failed > 0) {
  console.error("tests are failing (" + report.failed + "); refusing to promote anything");
  process.exit(1);
}
const covered = new Set(report.coveredFeatures || []);
let code = fs.readFileSync(registryPath, "utf8");
let promoted = 0, demoted = 0;

code = code.replace(/\{ id: "([^"]+)"([\s\S]*?)status: "(implemented|tested)"/g, (match, id, middle, status) => {
  const moduleOf = /module: "([^"]+)"/.exec(middle);
  const moduleId = moduleOf ? moduleOf[1] : "";
  const isCovered = covered.has(id) || covered.has(moduleId);
  let next = status;
  if (isCovered && status === "implemented") { next = "tested"; promoted++; }
  if (!isCovered && status === "tested") { next = "implemented"; demoted++; }
  return '{ id: "' + id + '"' + middle + 'status: "' + next + '"';
});

fs.writeFileSync(registryPath, code);
console.log("promoted " + promoted + ", demoted " + demoted + ", covered features: " + covered.size);
