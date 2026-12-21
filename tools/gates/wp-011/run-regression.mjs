#!/usr/bin/env node
// WP-011: regression over the gates of the leaves whose code this leaf changed (the records generator: WP-141 leaf
// 141.3, WP-206 leaf 206.1, WP-006 leaf 006.1): every CHECK of those ledgers runs again, from the repo root, and must
// exit 0 and print its EXPECT. The ledgers' own lint gates (which read their .unlazy/ copies) are skipped.
// usage: node run-regression.mjs [--ledger <md> ...] [--must-flag]
// prints REGRESSION OK ledgers=<n> checks=<n> skipped=<n>; --must-flag (positive control, with a fixture ledger that
// holds a failing CHECK): REGRESSION CONTROL FLAGGED <gate>.
import { spawnSync } from "node:child_process";
import fs from "node:fs";

const a = process.argv.slice(2);
const given = a.flatMap((x, i) => (a[i - 1] === "--ledger" ? [x] : []));
const ledgers = given.length ? given : ["tests/gates/WP-141/leaf-wp-141.3.md", "tests/gates/WP-206/leaf-wp-206.1.md", "tests/gates/WP-006/leaf-wp-006.1.md"];
// EXPECT lines that this leaf changes on purpose, each with its reason (reported to the orchestrator, who owns those
// ledgers): the check must print the new text instead.
const DRIFT = {
  // Applies only while the ledger still pins the old count (from): WP-006 b21 fix 5 replaced that pin with floors plus an
  // independently collected count, which the 8 new tests satisfy as written (wave-2 integration, 2026-12-21).
  "leaf-wp-006.1.md G22": { from: "PY TESTS OK records=153 pc=123 wp005=17 wp006=12", expect: "PY TESTS OK records=161 pc=123 wp005=17 wp006=12", why: "WP-011 adds 8 records tests (tools/records/tests/test_items_terminal.py): 153 -> 161" },
};
const bad = [];
const drifted = [];
let n = 0, skipped = 0;
for (const L of ledgers) {
  const text = fs.readFileSync(L, "utf8");
  for (const m of text.matchAll(/^- \[[ x]\] (\w+):[^\n]*\n\s+CHECK: ([^\n]+)\n\s+EXPECT: ([^\n]+)/gm)) {
    const [, id, check, expect0] = m;
    const d0 = DRIFT[`${L.split("/").pop()} ${id}`];
    const d = d0 && d0.from === expect0.trim() ? d0 : null;
    const expect = d ? d.expect : expect0;
    if (d) drifted.push(`${L.split("/").pop()} ${id}`);
    if (/lint-ledger\.mjs \.unlazy\//.test(check)) { skipped++; continue; }
    n++;
    const r = spawnSync("sh", ["-c", check], { encoding: "utf8", timeout: 600000 });
    const out = (r.stdout || "") + (r.stderr || "");
    if (r.status !== 0 || !out.includes(expect.trim())) bad.push(`${L.split("/").pop()} ${id}: exit ${r.status}, ${out.trim().split("\n").pop().slice(0, 200)}`);
  }
}
for (const b of bad) console.log("FAIL " + b);
if (a.includes("--must-flag")) {
  if (bad.length) { console.log(`REGRESSION CONTROL FLAGGED ${bad[0].split(":")[0]}`); process.exit(0); }
  console.error("FAIL control: every check passed"); process.exit(1);
}
if (bad.length) process.exit(1);
console.log(`REGRESSION OK ledgers=${ledgers.length} checks=${n} skipped=${skipped} drift=${drifted.join(",") || "none"}`);
