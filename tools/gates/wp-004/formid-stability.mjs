#!/usr/bin/env node
// leaf-prep-b1-tooling:G11, G12 (WP-004 draft; MASTER-PLAN s.2.2 "Authoring mode", WP-004 first gate; final audit P-04).
// Mode (A): SkipTracer.esm edited directly with CKPE AllowSaveESM, saved twice. Mode (B): an .esp work file saved
// twice and converted twice to a same-named .esm. Each step is dumped with tools/xedit/SkTr_DumpRecords.pas; this
// script compares the dumps of each mode in the order given:
//  - every record of an earlier dump keeps its signature and object ID in every later dump (by EditorID; records
//    without an EditorID by signature and object ID), so no record is renumbered or lost;
//  - no object ID is reused by a different record;
//  - masters are the same in every dump, and the header flags are the same between dumps of the same file name
//    (an .esp and its converted .esm differ in the ESM flag by design).
// Records added between steps are allowed (they are listed). Prints "MODE <m> STABLE|UNSTABLE ..." per mode, then
// "STABLE MODES=<list>" (exit 0 when at least one mode is stable). The choice is the orchestrator's (manual gate).
//   --mode A <dump> <dump> [...] [--mode B <dump> <dump> [...]] [--file <plugin>] [--must-flag]
// --must-flag: positive control; prints CONTROL FLAGGED only when every mode given is UNSTABLE.
import { finish, fromRoot, readText } from "./lib.mjs";
import { parseDump } from "../../xedit/dump-format.mjs";

const argv = process.argv.slice(2);
const modes = [];
let fileName = null, mustFlag = false;
for (let i = 0; i < argv.length; i++) {
  if (argv[i] === "--mode") modes.push({ name: argv[++i], dumps: [] });
  else if (argv[i] === "--file") fileName = argv[++i];
  else if (argv[i] === "--must-flag") mustFlag = true;
  else if (modes.length) modes[modes.length - 1].dumps.push(argv[i]);
  else { console.error("a dump path before any --mode"); process.exit(2); }
}
const failures = [];
if (!modes.length) failures.push("no --mode given");

function load(p) {
  const d = parseDump(readText(fromRoot(p)));
  const f = fileName ? d.files.find((x) => x.name.toLowerCase() === fileName.toLowerCase()) : d.files.length === 1 ? d.files[0] : null;
  if (!f) throw new Error(p + ": pick the plugin with --file (files: " + d.files.map((x) => x.name).join(", ") + ")");
  return { path: p, file: f };
}

export function compareRuns(runs) {
  const problems = [], added = [];
  for (let i = 1; i < runs.length; i++) {
    const a = runs[i - 1].file, b = runs[i].file, tag = runs[i - 1].path + " -> " + runs[i].path;
    if (a.masters.join(",") !== b.masters.join(",")) problems.push(tag + ": masters changed");
    if (a.name.toLowerCase() === b.name.toLowerCase() && a.flags !== b.flags) problems.push(tag + ": header flags 0x" + a.flags.toString(16) + " -> 0x" + b.flags.toString(16));
    const byEdid = new Map(b.records.filter((r) => r.edid).map((r) => [r.edid.toLowerCase(), r]));
    const byObj = new Map(b.records.map((r) => [r.sig + ":" + r.obj, r]));
    for (const r of a.records) {
      if (r.edid) {
        const o = byEdid.get(r.edid.toLowerCase());
        if (!o) problems.push(tag + ": " + r.edid + " lost");
        else if (o.obj !== r.obj || o.sig !== r.sig) problems.push(tag + ": " + r.edid + " " + r.sig + ":" + r.obj + " -> " + o.sig + ":" + o.obj);
      } else if (!byObj.has(r.sig + ":" + r.obj)) problems.push(tag + ": " + r.sig + ":" + r.obj + " (no EditorID) lost");
    }
    const aObj = new Map(a.records.map((r) => [r.obj, r]));
    for (const r of b.records) {
      const o = aObj.get(r.obj);
      if (o && o.edid && r.edid && o.edid.toLowerCase() !== r.edid.toLowerCase()) problems.push(tag + ": object ID " + r.obj + " reused: " + o.edid + " -> " + r.edid);
      if (!o) added.push(tag + ": new " + r.sig + ":" + r.obj + " " + r.edid);
    }
  }
  return { problems, added };
}

const stable = [];
for (const m of modes) {
  if (m.dumps.length < 2) { failures.push("mode " + m.name + " needs at least two dumps"); continue; }
  let runs;
  try { runs = m.dumps.map(load); } catch (e) { failures.push(e.message); continue; }
  const { problems, added } = compareRuns(runs);
  const recs = runs[runs.length - 1].file.records.length;
  console.log("MODE " + m.name + " " + (problems.length ? "UNSTABLE" : "STABLE") + " runs=" + runs.length + " records=" + recs);
  for (const p of problems) console.log("  " + p);
  for (const a of added) console.log("  " + a);
  if (!problems.length) stable.push(m.name);
}
if (mustFlag) {
  if (stable.length) failures.push("mode(s) " + stable.join(",") + " reported stable; the control must be unstable");
  finish(failures, "CONTROL FLAGGED");
} else {
  if (!stable.length) failures.push("no mode is stable");
  finish(failures, "STABLE MODES=" + stable.join(","));
}
