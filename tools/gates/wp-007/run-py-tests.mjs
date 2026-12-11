#!/usr/bin/env node
// leaf-wp-007.1:G20. The Python suites WP-007 touches stay green: tools/records (esp.py and sktr_records.py changed
// for PE-6), tools/pc (the MO2 and game loop the fresh-install run uses), the WP-005 run driver (its harness variants
// are reused), the WP-007 fresh-install runner (tests/gates/WP-007/bor) and the PE-6 tests (tests/gates/WP-007/py;
// kept out of tools/records/tests so the suite count leaf-wp-005.1 pins stays 109). unittest discover through lib.mjs py() (the repo venv on bor).
// Each suite must report OK with no skipped test and at least one test. Prints PY TESTS OK records=<n> pc=<n> ...
import { existsSync } from "node:fs";
import { py, finish, fromRoot } from "./lib.mjs";

const suites = [
  ["records", fromRoot("tools/records/tests")],
  ["pc", fromRoot("tools/pc/tests")],
  ["wp005", fromRoot("tests/gates/WP-005/bor")],
  ["wp007", fromRoot("tests/gates/WP-007/bor")],
  ["pe6", fromRoot("tests/gates/WP-007/py")],
];
const problems = [], counts = [];
for (const [name, dir] of suites) {
  if (!existsSync(dir)) { problems.push(name + ": no folder " + dir); continue; }
  const r = py(["-m", "unittest", "discover", "-s", dir, "-t", dir]);
  const m = r.err.match(/^Ran (\d+) tests? in/m);
  const ok = r.code === 0 && /^OK\s*$/m.test(r.err);
  counts.push(`${name}=${m ? m[1] : "?"}`);
  if (!ok || !m || Number(m[1]) < 1) problems.push(`${name}: ${r.err.trim().split(/\r?\n/).slice(-3).join(" | ")}`);
  if (/skipped/i.test(r.err.split(/\r?\n/).slice(-2).join(" "))) problems.push(name + ": a test was skipped");
}
finish(problems, "PY TESTS OK " + counts.join(" "));
