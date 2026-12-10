#!/usr/bin/env node
// WP-205: docs/parts/WP-205/text-only-results.md has one row per probe whose
// result equals the probe's result.json, a command and an evidence path, and a
// fallback for every row that is not PROVEN.
// usage: node check-table.mjs --doc <md> --evidence <dir> [--must-flag E_CODE]
import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
const opt = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : undefined; };
const doc = opt("--doc"), ev = opt("--evidence"), mustFlag = opt("--must-flag");
const PROBES = ["P1", "P2", "P2b", "P2c", "P2d", "P3", "P4", "P5", "P6", "P7", "P8", "P9", "P10", "P11"];
const errors = []; const flag = (c, m) => errors.push(`${c}: ${m}`);

let md = "";
try { md = fs.readFileSync(doc, "utf8"); } catch { flag("E_NO_DOC", doc); }
// Table row: | P2b | title | RESULT | command | evidence | fallback | notes |
const rows = new Map();
for (const line of md.split(/\r?\n/)) {
  const m = line.match(/^\|\s*(P\d+[a-d]?)\s*\|/);
  if (!m) continue;
  const cells = line.split("|").slice(1, -1).map((s) => s.trim());
  if (rows.has(m[1])) flag("E_DUP_ROW", m[1]);
  rows.set(m[1], cells);
}
for (const p of PROBES) {
  const c = rows.get(p);
  if (!c) { flag("E_NO_ROW", p); continue; }
  if (c.length < 6) { flag("E_ROW_SHAPE", `${p} has ${c.length} cells (need 6+)`); continue; }
  const [, , result, command, evidence, fallback] = c;
  let j = null;
  try { j = JSON.parse(fs.readFileSync(path.join(ev, p, "result.json"), "utf8").replace(/^﻿/, "")); } catch { flag("E_NO_RESULT", p); }
  if (j && j.result !== result.replace(/\*/g, "")) flag("E_MISMATCH", `${p} table says ${result}, result.json says ${j.result}`);
  if (!command || command === "-") flag("E_NO_COMMAND", p);
  if (!/evidence\//.test(evidence)) flag("E_NO_EVIDENCE_PATH", p);
  if (result.replace(/\*/g, "") !== "PROVEN" && (!fallback || fallback === "-" || fallback.length < 8)) flag("E_NO_FALLBACK", p);
}
if (mustFlag) {
  if (errors.some((e) => e.startsWith(mustFlag + ":"))) { console.log(`CONTROL FLAGGED ${mustFlag}`); process.exit(0); }
  console.log(`control NOT flagged ${mustFlag}; errors: ${errors.join(" | ") || "none"}`); process.exit(1);
}
if (errors.length) { errors.forEach((e) => console.log(e)); process.exit(1); }
console.log(`RESULTS TABLE OK (${PROBES.length} probes)`);
