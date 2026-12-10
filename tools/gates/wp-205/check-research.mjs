#!/usr/bin/env node
// WP-205: the research file's evidence column is updated from the probes.
// Reads the bor copy of research/tooling/text-only-alternatives.md
// (docs/parts/WP-205/text-only-alternatives.bor.md). Every §2 row a probe
// covers must carry "bor: <RESULT> (Pn)" with RESULT = PROVEN|PARTIAL|FAILED|NEEDS-EYES
// matching that probe's result.json, and every §4 check must carry the same tag.
// usage: node check-research.mjs --doc <md> --evidence <dir> [--must-flag E_CODE]
import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
const opt = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : undefined; };
const doc = opt("--doc"), ev = opt("--evidence"), mustFlag = opt("--must-flag");
const errors = []; const flag = (c, m) => errors.push(`${c}: ${m}`);
// §2 row id -> probe that tests it
const ROWS = {
  "CK-02": "P5", "CK-03": "P6", "CK-04": "P5", "CK-05": "P5", "CK-07": "P4", "CK-09": "P4", "CK-10": "P8", "CK-11": "P5", "CK-12": "P11",
  "GM-01": "P2", "GM-02": "P2c", "GM-03": "P2", "GM-07": "P2d", "GM-08": "P3", "GM-09": "P3", "GM-12": "P2",
  "MO-01": "P10", "MO-02": "P10", "MO-03": "P10", "XE-01": "P11", "WW-01": "P7", "WW-02": "P7",
};
const result = (p) => { try { return JSON.parse(fs.readFileSync(path.join(ev, p, "result.json"), "utf8").replace(/^﻿/, "")).result; } catch { return null; } };
let md = "";
try { md = fs.readFileSync(doc, "utf8"); } catch { flag("E_NO_DOC", doc); }
const lines = md.split(/\r?\n/);
for (const [id, p] of Object.entries(ROWS)) {
  const row = lines.find((l) => l.startsWith(`| ${id} |`));
  if (!row) { flag("E_NO_ROW", id); continue; }
  const m = row.match(/bor: (PROVEN|PARTIAL|FAILED|NEEDS-EYES) \((P\d+[a-d]?)\)/);
  if (!m) { flag("E_NOT_UPDATED", `${id} has no "bor: RESULT (${p})" tag`); continue; }
  if (m[2] !== p) flag("E_WRONG_PROBE", `${id} cites ${m[2]}, expected ${p}`);
  else if (result(p) !== m[1]) flag("E_MISMATCH", `${id} says ${m[1]}, ${p}/result.json says ${result(p)}`);
}
const sec4 = md.split(/^## 4\./m)[1]?.split(/^## 5\./m)[0] || "";
const items = sec4.split(/\r?\n/).filter((l) => /^\d+\.\s/.test(l));
if (items.length < 8) flag("E_NO_SEC4", `§4 has ${items.length} numbered checks (need 8)`);
for (const it of items) if (!/\[bor WP-205: (P\d+[a-d]?:? (PROVEN|PARTIAL|FAILED|NEEDS-EYES),? ?)+\]/.test(it)) flag("E_NOT_UPDATED", `§4 item without bor tag: ${it.slice(0, 50)}`);
if (mustFlag) {
  if (errors.some((e) => e.startsWith(mustFlag + ":"))) { console.log(`CONTROL FLAGGED ${mustFlag}`); process.exit(0); }
  console.log(`control NOT flagged ${mustFlag}; errors: ${errors.join(" | ") || "none"}`); process.exit(1);
}
if (errors.length) { errors.forEach((e) => console.log(e)); process.exit(1); }
console.log(`RESEARCH EVIDENCE UPDATED (${Object.keys(ROWS).length} rows, ${items.length} checks)`);
