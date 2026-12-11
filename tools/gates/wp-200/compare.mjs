#!/usr/bin/env node
// WP-200: compares the cloud checker's result list with the CK compiler's on the 20 samples of samples.json.
//   --cloud <csv> --ck <csv> [--samples <samples.json>] [--must-flag <n>]
// Both lists use the columns file,verdict,line,col,message (tools/papyrus-check/lib.mjs). A sample matches when both
// lists have a row for it, the verdicts are equal, and for FAIL the recorded error line is equal (columns are not
// compared: the CK counts them from 0, Caprica from 1). Both lists record a failing script's LOWEST error line
// (tools/papyrus-check/lib.mjs lowestError), not the first one printed: both compilers print errors in pass order, not
// line order (the CK printed P07's (12,2) before (11,11) on bor, 2026-12-11), so "first printed" compared pass order.
// tools/gates/wp-200/compare-all-errors.mjs compares every error line in the cloud. Every sample of the 20 must match. Probe rows, when both lists have them,
// are printed as INFO lines and never decide the result.
// Prints one line per sample (SAME or DIFF), then RESULTS MATCH samples=20, or exits 1 with RESULTS DIFFER diffs=<k>.
// --must-flag <n> is the positive control: exit 0 with CONTROL FLAGGED MISMATCH only when exactly n samples differ.
import path from "node:path";
import { REPO_ROOT, readText, readResults } from "../../papyrus-check/lib.mjs";

function die(msg) { console.error("ERROR: " + msg); process.exit(2); }
const argv = process.argv.slice(2);
const opt = {};
for (let i = 0; i < argv.length; i += 2) {
  if (!argv[i].startsWith("--") || i + 1 >= argv.length) die(`bad arguments near ${argv[i]}`);
  opt[argv[i]] = argv[i + 1];
}
if (!opt["--cloud"] || !opt["--ck"]) die("usage: --cloud <csv> --ck <csv> [--samples <json>] [--must-flag <n>]");
const manifest = JSON.parse(readText(path.resolve(REPO_ROOT, opt["--samples"] || "tests/gates/WP-200/samples/samples.json")));
const key = (f) => f.replace(/\\/g, "/").toLowerCase();
const index = (rows) => { const m = new Map(); for (const r of rows) m.set(key(r.file), r); return m; };
const cloud = index(readResults(path.resolve(REPO_ROOT, opt["--cloud"])));
const ck = index(readResults(path.resolve(REPO_ROOT, opt["--ck"])));

const fmt = (r) => (r ? (r.verdict === "PASS" ? "PASS" : `FAIL@${r.line}`) : "MISSING");
let diffs = 0;
const samples = manifest.samples || [];
if (samples.length !== 20) die(`samples.json lists ${samples.length} samples, not 20`);
for (const s of samples) {
  const a = cloud.get(key(s.file)), b = ck.get(key(s.file));
  const same = a && b && a.verdict === b.verdict && (a.verdict === "PASS" || a.line === b.line) && ["PASS", "FAIL"].includes(a.verdict);
  if (!same) diffs++;
  console.log(`${same ? "SAME" : "DIFF"} ${s.id} ${s.kind} cloud=${fmt(a)} ck=${fmt(b)} ${s.file}${!same && b && b.message ? "  ck: " + b.message : ""}`);
}
for (const p of manifest.probes || []) {
  const a = cloud.get(key(p.file)), b = ck.get(key(p.file));
  if (a || b) console.log(`INFO probe ${p.id} cloud=${fmt(a)} ck=${fmt(b)} ${p.file}${b && b.message ? "  ck: " + b.message : ""}`);
}
if (opt["--must-flag"] !== undefined) {
  const want = Number(opt["--must-flag"]);
  if (diffs === want && want > 0) console.log("CONTROL FLAGGED MISMATCH");
  else { console.error(`FAIL: positive control expected ${want} differing sample(s), saw ${diffs}`); process.exitCode = 1; }
} else if (diffs) {
  console.log(`RESULTS DIFFER diffs=${diffs} samples=${samples.length}`);
  process.exitCode = 1;
} else {
  console.log(`RESULTS MATCH samples=${samples.length}`);
}
