#!/usr/bin/env node
/* Packages the plugin into dist/artisan-<version>.zip.
   The archive contains only what Photoshop needs plus the documentation. */
"use strict";
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

const root = path.join(__dirname, "..");
const pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
const version = pkg.version;
const distDir = path.join(root, "dist");
const stage = path.join(distDir, "artisan");
const zipName = "artisan-" + version + ".zip";
const zipPath = path.join(distDir, zipName);

const INCLUDE = ["manifest.json", "index.html", "package.json", "README.md", "LICENSE",
  "CHANGELOG.md", "DEVELOPMENT_STATUS.md", "src", "styles", "icons", "assets", "presets", "docs"];
const SKIP = /(^|\/)(node_modules|dist|\.git|\.DS_Store)/;

function copy(src, dest) {
  const stat = fs.statSync(src);
  if (stat.isDirectory()) {
    fs.mkdirSync(dest, { recursive: true });
    fs.readdirSync(src).forEach(entry => {
      if (SKIP.test(entry)) return;
      copy(path.join(src, entry), path.join(dest, entry));
    });
  } else {
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(src, dest);
  }
}

fs.rmSync(distDir, { recursive: true, force: true });
fs.mkdirSync(stage, { recursive: true });

let files = 0;
INCLUDE.forEach(entry => {
  const from = path.join(root, entry);
  if (!fs.existsSync(from)) { console.warn("missing: " + entry); return; }
  copy(from, path.join(stage, entry));
  const stat = fs.statSync(from);
  files += stat.isDirectory() ? fs.readdirSync(from, { recursive: true }).length : 1;
});

/* a manifest without a version match is a broken build */
const staged = JSON.parse(fs.readFileSync(path.join(stage, "manifest.json"), "utf8"));
if (staged.version !== version) {
  console.error("manifest version " + staged.version + " does not match package " + version);
  process.exit(1);
}

let zipOk = true;
try {
  execFileSync("zip", ["-qr", zipPath, "artisan"], { cwd: distDir, stdio: "inherit" });
} catch (e) {
  zipOk = false;
  console.warn("zip binary not available, falling back to python");
  execFileSync("python3", ["-c",
    "import shutil,sys; shutil.make_archive(sys.argv[1], 'zip', sys.argv[2])",
    zipPath.replace(/\.zip$/, ""), distDir], { stdio: "inherit" });
}
const size = fs.existsSync(zipPath) ? fs.statSync(zipPath).size : 0;
console.log("built " + path.relative(root, zipPath) + " (" + (size / 1024).toFixed(1) + " KB, " + files + " files)" +
  (zipOk ? "" : " [python zip]"));
