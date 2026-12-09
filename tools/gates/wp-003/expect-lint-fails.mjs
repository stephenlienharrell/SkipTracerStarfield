#!/usr/bin/env node
// leaf-wp-003.1:G9. Positive control for G8: the vendored `gate-lint.mjs --strict` rejects a weak
// ledger, and rejects it for quality reasons (not a parse error or a crash).
//
//   node tools/gates/wp-003/expect-lint-fails.mjs <weak-ledger.md>
//
// Runs the vendored linter twice with the same Node: `--strict` (must exit 1, print LINT FINDINGS
// and never LINT OK) and `--strict --json` (must report ok=false, 0 parse errors, and the rules
// tautological-check, weak-expect, activity-not-outcome and unmeasured-number). Prints
// LINT CONTROL OK only after every assertion passes.
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fromRoot, finish, run } from "./lib.mjs";

const LINT = fromRoot("tools", "unlazy", "scripts", "gate-lint.mjs");
const REQUIRED_RULES = ["tautological-check", "weak-expect", "activity-not-outcome", "unmeasured-number"];

run(() => {
  const target = process.argv[2];
  if (!target || process.argv.length !== 3) throw new Error("usage: expect-lint-fails.mjs <weak-ledger.md>");
  const ledger = path.resolve(target);
  const failures = [];

  const plain = spawnSync(process.execPath, [LINT, "--strict", ledger], { encoding: "utf8", windowsHide: true });
  const plainOut = String(plain.stdout) + String(plain.stderr);
  if (plain.status !== 1) failures.push("gate-lint --strict exited " + plain.status + ", expected 1 (strict findings)");
  if (!/LINT FINDINGS/.test(plainOut)) failures.push("gate-lint --strict did not print LINT FINDINGS");
  if (/LINT OK/.test(plainOut)) failures.push("gate-lint --strict printed LINT OK for the weak ledger");

  const json = spawnSync(process.execPath, [LINT, "--strict", "--json", ledger], { encoding: "utf8", windowsHide: true });
  let report = null;
  try { report = JSON.parse(json.stdout); } catch { failures.push("gate-lint --json output is not JSON"); }
  if (report) {
    if (report.ok !== false) failures.push("JSON report ok is not false");
    if (report.errors !== 0) failures.push("weak ledger has " + report.errors + " parse error(s); it must be well formed so quality rules reject it");
    const rules = new Set(report.findings.map((f) => f.rule));
    for (const rule of REQUIRED_RULES) if (!rules.has(rule)) failures.push("expected finding missing: " + rule);
    console.log("strict lint findings: " + [...rules].sort().join(", "));
  }
  finish(failures, "LINT CONTROL OK");
});
