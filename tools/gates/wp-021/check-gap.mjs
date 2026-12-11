#!/usr/bin/env node
// leaf-wp-021.1 (cloud): the cleanup gap is real and recorded. The acceptance asks for a second removal "with the
// cleanup routine run first". Prepare to uninstall (F-72, WP-061) and Go to ground (F-58) are not merged, so the
// stand-in runs the one merged shutdown path, SkTr:CoreQuest.StopSystems(), plus stand-ins for the missing steps.
//   E_GAP_STALE    some script under scripts/Source (or --src DIR) declares a function or state whose name says
//                  uninstall, go to ground or go dark: a real routine exists, so the stand-in must be replaced by it
//                  and this gap closed.
//   E_NO_STOP      SkTr:CoreQuest has no StopSystems function (the stand-in calls it).
//   E_GAP_LINE     the results doc has no "GAP: no Prepare to uninstall routine" line under ## Gaps.
// Options: --src DIR, --doc FILE, --must-flag CODE,... (control). Token CLEANUP GAP RECORDED (<n> scripts scanned).
import path from "node:path";
import { parseArgs, finish, finishControl, readText, stripPapyrus, walk, rel, RESULTS_DOC, REPO_ROOT } from "./lib.mjs";

const { flags } = parseArgs(process.argv.slice(2), ["--src", "--doc", "--must-flag"]);
const src = path.resolve(REPO_ROOT, flags["--src"] || "scripts/Source");
const doc = path.resolve(REPO_ROOT, flags["--doc"] || RESULTS_DOC);
const findings = [];
const add = (code, msg) => findings.push({ code, msg });
const NAME = /(uninstall|go_?to_?ground|go_?dark)/i;

const files = walk(src, (f) => f.toLowerCase().endsWith(".psc"));
let stop = false;
for (const f of files) {
  const code = stripPapyrus(readText(f));
  for (const m of code.matchAll(/^\s*(?:[\w:\[\]]+\s+)?(Function|Event|State)\s+(\w+)/gim)) {
    if (NAME.test(m[2])) add("E_GAP_STALE", `${rel(f)} declares ${m[1]} ${m[2]}`);
    if (/CoreQuest\.psc$/i.test(f) && m[1].toLowerCase() === "function" && m[2] === "StopSystems") stop = true;
  }
}
if (!files.length) add("E_NO_STOP", `no scripts under ${rel(src)}`);
else if (!stop) add("E_NO_STOP", "no SkTr:CoreQuest StopSystems function");
const md = readText(doc);
const gaps = md.split(/\r?\n## /).find((s) => s.startsWith("Gaps")) || "";
if (!/^GAP: no Prepare to uninstall routine/m.test(gaps)) add("E_GAP_LINE", `${rel(doc)} has no GAP line under ## Gaps`);

if (flags["--must-flag"]) finishControl(new Set(findings.map((f) => f.code)), flags["--must-flag"]);
else finish(findings.map((f) => `${f.code} ${f.msg}`), `CLEANUP GAP RECORDED (${files.length} scripts scanned)`);
