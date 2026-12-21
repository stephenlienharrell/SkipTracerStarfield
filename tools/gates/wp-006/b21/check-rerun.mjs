#!/usr/bin/env node
// leaf-fix-b21.1 G10/G10c: the 006.1 and 044.1 cloud ledgers stay ALL MET after the b21 fixes.
// For each pair (committed ledger, its gate-check output under tests/gates/WP-006/evidence/b21/, written through the
// redacting wrapper): n = the gates in the committed ledger ("- [ ] Gx:" / "- [x] Gx:" lines); the output must hold
// "<ledger file>: <n> gates" and "ALL MET (<n> met"; every gate of the committed ledger must be ticked with automatic
// evidence (the copy committed after the run). Prints RERUN ALL MET ledgers=2.
//   --control  synthetic outputs for the 006.1 ledger: one ending UNMET, one whose met count is one short of the
//              ledger's gate count, must each be flagged; prints RERUN CONTROL FLAGGED
import path from "node:path";
import { readFileSync, existsSync } from "node:fs";
import { REPO_ROOT } from "../../common/python.mjs";

const PAIRS = [["tests/gates/WP-006/leaf-wp-006.1.md", "tests/gates/WP-006/evidence/b21/gate-check-leaf-wp-006.1-cloud.txt"],
  ["tests/gates/WP-044/leaf-wp-044.1.md", "tests/gates/WP-006/evidence/b21/gate-check-leaf-wp-044.1-cloud.txt"]];
const read = (f) => readFileSync(path.resolve(REPO_ROOT, f), "utf8").replace(/\r\n?/g, "\n");

export function check(ledgerText, ledgerName, out) {
  const problems = [];
  const gates = ledgerText.split("\n").filter((l) => /^- \[[ xX]\] G\w+:/.test(l));
  const n = gates.length;
  if (!n) problems.push(ledgerName + ": no gates");
  const unticked = gates.filter((l) => !/^- \[[xX]\]/.test(l)).map((l) => l.split(":")[0]);
  if (unticked.length) problems.push(ledgerName + ": not ticked: " + unticked.join(", "));
  const blocks = ledgerText.split(/\n(?=- \[[ xX]\] G\w+:)/).slice(1);
  const noEv = blocks.filter((b) => !/^\s+EVIDENCE: automatic-evidence=v1;/m.test(b)).map((b) => b.split(":")[0]);
  if (noEv.length) problems.push(ledgerName + ": no automatic evidence: " + noEv.join(", "));
  if (!out.includes(path.basename(ledgerName) + ": " + n + " gates")) problems.push(ledgerName + ": output lacks '" + path.basename(ledgerName) + ": " + n + " gates'");
  if (!new RegExp("^ALL MET \\(" + n + " met", "m").test(out)) problems.push(ledgerName + ": output does not end ALL MET (" + n + " met ...): " + out.trim().split("\n").slice(-2).join(" | "));
  if (/^UNMET: /m.test(out)) problems.push(ledgerName + ": output has an UNMET line");
  return problems;
}

if (!process.argv.includes("--control")) {
  const problems = [];
  for (const [l, o] of PAIRS) {
    if (!existsSync(path.resolve(REPO_ROOT, o))) { problems.push("missing " + o); continue; }
    problems.push(...check(read(l), l, read(o)));
  }
  if (problems.length) { for (const p of problems) console.error("FAIL: " + p); process.exit(1); }
  console.log("RERUN ALL MET ledgers=" + PAIRS.length);
} else {
  const [l] = PAIRS[0];
  const text = read(l);
  const n = text.split("\n").filter((x) => /^- \[[ xX]\] G\w+:/.test(x)).length;
  const base = path.basename(l);
  const unmet = `${base}: ${n} gates\nUNMET: 1 (met: ${n - 1}, reran: ${n}, previously met reverified: ${n})\n  leaf-wp-006.1:G37\n`;
  const short = `${base}: ${n} gates\nALL MET (${n - 1} met, reran: ${n - 1}, previously met reverified: ${n - 1})\n`;
  const good = `${base}: ${n} gates\nALL MET (${n} met, reran: ${n}, previously met reverified: ${n})\n`;
  const fails = [];
  if (!check(text, l, unmet).length) fails.push("an UNMET output was not flagged");
  if (!check(text, l, short).some((p) => p.includes("ALL MET"))) fails.push("a met count one short was not flagged");
  if (check(text, l, good).length) fails.push("the good synthetic output was flagged: " + check(text, l, good).join("; "));
  if (fails.length) { for (const f of fails) console.error("FAIL: " + f); process.exit(1); }
  console.log("RERUN CONTROL FLAGGED");
}
