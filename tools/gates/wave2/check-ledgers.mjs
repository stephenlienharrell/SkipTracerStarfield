#!/usr/bin/env node
// leaf-wave2-integrate.1 G1/G1c: the committed re-runs (tests/gates/WAVE2/evidence/ledgers, written by run-ledgers.mjs)
// cover every ledger of ledgers.mjs, are for this tree (index sourceSha256 equals a fresh source hash), each output file
// is the one indexed (sha256), and each ends ALL MET with the committed ledger's gate count, or UNMET with exactly
// gates that were already unmet on a68793d before wave 2 (ledgers.mjs PRE_EXISTING). Prints one line per ledger, then
//   LEDGERS ALL MET n=<n> gates=<sum> preexisting=<list>
//   --control: the same judge on fixture variants of real outputs must flag each: an output ending UNMET on a gate
//              not in PRE_EXISTING (E_UNMET), a gate count off by one (E_COUNT), and a stale source hash (E_STALE);
//              prints LEDGERS CONTROL FLAGGED E_UNMET,E_COUNT,E_STALE
import fs from "node:fs";
import path from "node:path";
import { REPO, sha256 } from "./lib.mjs";
import { LEDGERS, EVIDENCE_DIR, PRE_EXISTING, sourceHash, judge } from "./ledgers.mjs";

const dir = path.join(REPO, EVIDENCE_DIR);
const idx = JSON.parse(fs.readFileSync(path.join(dir, "index.json"), "utf8"));
const fresh = sourceHash();
const read = (L) => fs.readFileSync(path.join(REPO, L), "utf8");
// .txt is checked out CRLF (.gitattributes): judge and hash the LF form, as run-ledgers.mjs wrote it
const out = (name) => fs.readFileSync(path.join(dir, name + ".txt"), "utf8").replace(/\r\n/g, "\n");

if (process.argv.includes("--control")) {
  const seen = [];
  const L = "tests/gates/WP-006/leaf-fix-b21.1.md", name = "leaf-fix-b21.1";
  const good = out(name), ledger = read(L);
  if (!judge(name, ledger, good).ok) { console.error("FAIL control base: the real output does not pass"); process.exit(1); }
  const unmetOut = good.replace(/^ALL MET \((\d+) met, reran: (\d+)([^\n]*)$/m, (m, a, b, c) => `UNMET: 1 (met: ${a - 1}, reran: ${b}${c})\n  ${name}:G7`);
  if (judge(name, ledger, unmetOut).problems.some((p) => p.startsWith("E_UNMET"))) seen.push("E_UNMET");
  const countOut = good.replace(/^(leaf-fix-b21\.1\.md: )(\d+)( gates)$/m, (m, a, b, c) => a + (Number(b) + 1) + c);
  if (judge(name, ledger, countOut).problems.some((p) => p.startsWith("E_COUNT"))) seen.push("E_COUNT");
  // a one-byte edit of a file the ledgers ran over (tools/records/recordslib/planner.py) must make the index stale
  const edited = sourceHash(REPO, { "tools/records/recordslib/planner.py": read("tools/records/recordslib/planner.py") + "\n" });
  if (idx.ledgers[name].sourceSha256 === fresh && edited !== fresh) seen.push("E_STALE");
  const want = "E_UNMET,E_COUNT,E_STALE";
  if (seen.join(",") !== want) { console.error("FAIL control flagged only: " + seen.join(",")); process.exit(1); }
  console.log("LEDGERS CONTROL FLAGGED " + want);
  process.exit(0);
}

const fails = [];
let gates = 0;
const pre = [];
for (const L of LEDGERS) {
  const name = path.basename(L, ".md");
  const e = idx.ledgers[name];
  if (!e) { fails.push(`E_MISSING ${name}: not re-run`); continue; }
  if (e.ledger !== L) fails.push(`E_LEDGER ${name}: indexed ${e.ledger}`);
  if (e.sourceSha256 !== fresh) fails.push(`E_STALE ${name}: run on source ${e.sourceSha256.slice(0, 12)}, the tree is ${fresh.slice(0, 12)}`);
  let text;
  try { text = out(name); } catch { fails.push(`E_MISSING ${name}: no output file`); continue; }
  if (sha256(text) !== e.outputSha256) fails.push(`E_OUTPUT ${name}: output file differs from the indexed run`);
  const j = judge(name, read(L), text);
  if (!j.ok) fails.push(`${name}: ${j.problems.join("; ")}`);
  gates += j.total;
  if (j.unmet.length) pre.push(`${name}:${j.unmet.join("+")}`);
  console.log(`${j.ok ? "MET " : "BAD "} ${name} ${j.met}/${j.total}${j.unmet.length ? " pre-existing unmet " + j.unmet.join(",") : ""}`);
}
if (fails.length) { for (const f of fails) console.error("FAIL " + f); process.exit(1); }
console.log(`LEDGERS ALL MET n=${LEDGERS.length} gates=${gates} preexisting=${pre.join(",") || "none"}`);
