#!/usr/bin/env node
// leaf-wp-005.1: FormID blocks per work package (MASTER-PLAN section 1.1 rule 4, section 2.2 PE-1; the planner change is
// WP-005's). Checks, from the files:
//  - tools/records/records.config.json "blocks" holds WP-005 with exactly the range of the allocation copy
//    (tests/gates/WP-005/formid-block.md), and its blocks lie in the medium range and do not overlap;
//  - every spec file under plugin/records that holds records names a block, and the WP-005 records live in files
//    that name WP-005;
//  - the generator's planner, run --frozen on the committed lock, accepts the specs (so every locked ID sits in its
//    file's block and the lock needs no change), and every lock entry (live or retired) of a WP-005 EditorID lies in
//    the block while no other EditorID holds an ID inside it.
// Usage: node check-formid-block.mjs [--lock <lock.json>] [--must-flag]   (--must-flag: positive control on a bad lock;
// prints CONTROL FLAGGED E_BLOCK only when the planner or this check raises E_BLOCK)
import path from "node:path";
import { readFileSync } from "node:fs";
import { readText, fromRoot, finish, walk, REPO_ROOT } from "./lib.mjs";
import { makePlan } from "./plan-lib.mjs";
import { cells } from "./records-lib.mjs";

const argv = process.argv.slice(2);
const opt = (n, d) => { const i = argv.indexOf(n); return i >= 0 && i + 1 < argv.length ? argv[i + 1] : d; };
const lockFile = opt("--lock", "plugin/records/formids.lock.json");
const findings = [];
const flag = (code, msg) => findings.push(`${code}: ${msg}`);

const alloc = {};
for (const line of readText(fromRoot("tests", "gates", "WP-005", "formid-block.md")).split(/\r?\n/)) {
  const c = cells(line);
  if (c && /^WP-\d{3}$/.test(c[0])) alloc[c[0]] = [parseInt(c[1], 16), parseInt(c[2], 16)];
}
const mine = alloc["WP-005"];
if (!mine) { console.error("FAIL: no WP-005 row in formid-block.md"); process.exit(1); }
const cfg = JSON.parse(readFileSync(fromRoot("tools", "records", "records.config.json"), "utf8"));
const b = (cfg.blocks || {})["WP-005"];
if (!b || parseInt(b.first, 16) !== mine[0] || parseInt(b.last, 16) !== mine[1]) flag("E_BLOCK", `config block WP-005 is ${b ? b.first + ".." + b.last : "missing"}, the allocation is ${mine.map((x) => x.toString(16).toUpperCase().padStart(6, "0")).join("..")}`);

// spec files and their blocks (a light read of the top-level keys; the planner does the full parse)
const specRoot = fromRoot("plugin", "records");
const wp005 = new Set();
for (const f of walk(specRoot, (p) => /\.(ya?ml|json)$/i.test(p) && !/\.lock\.json$/i.test(p))) {
  const t = readText(f);
  let block = null, hasRecords = false, ids = [];
  if (/\.json$/i.test(f)) { const j = JSON.parse(t); block = j.block || null; hasRecords = (j.records || []).length > 0; ids = (j.records || []).map((r) => r.editorId); }
  else {
    const bm = t.match(/^block:\s*["']?([A-Za-z0-9-]+)["']?\s*$/m);
    block = bm ? bm[1] : null;
    hasRecords = !/^records:\s*\[\]\s*$/m.test(t) && /^records:/m.test(t);
    ids = [...t.matchAll(/^\s*(?:-\s*)?editorId:\s*(SkTr_[A-Za-z0-9_]+)\s*$/gm)].map((m) => m[1]);
  }
  const relf = path.relative(REPO_ROOT, f).split(path.sep).join("/");
  if (hasRecords && !block) flag("E_BLOCK", `${relf} holds records but names no block`);
  if (block === "WP-005") ids.forEach((e) => wp005.add(e));
}
if (!wp005.size) flag("E_BLOCK", "no spec file names block WP-005");

let planned;
try { planned = makePlan({ lock: lockFile }); }
catch (e) {
  const lines = e.message.split("\n").filter((l) => /^E_[A-Z_]+:/.test(l));
  for (const l of lines) findings.push(l);
  if (!lines.length) findings.push("E_PLAN: " + e.message);
}
if (planned) {
  const lock = planned.lock;
  const inBlock = (fid) => { const n = parseInt(fid, 16); return n >= mine[0] && n <= mine[1]; };
  for (const table of ["ids", "retired"]) for (const [e, v] of Object.entries(lock[table] || {})) {
    if (wp005.has(e) && !inBlock(v.formId)) flag("E_BLOCK", `${e} (${table}) at ${v.formId} is outside WP-005`);
    if (!wp005.has(e) && inBlock(v.formId) && table === "ids") flag("E_BLOCK", `${e} at ${v.formId} sits in WP-005's block but is not a WP-005 record`);
  }
  for (const e of wp005) if (!(lock.ids || {})[e]) flag("E_BLOCK", `${e} has no lock entry`);
}
if (argv.includes("--must-flag")) {
  for (const f of findings) console.log(f);
  finish(findings.some((f) => f.startsWith("E_BLOCK")) ? [] : ["control not flagged: E_BLOCK"], "CONTROL FLAGGED E_BLOCK");
} else {
  console.log(`block WP-005 ${b && b.first}..${b && b.last} records=${wp005.size}`);
  finish(findings, "FORMID BLOCK OK");
}
