#!/usr/bin/env node
// leaf-wp-006.1: the Python suites WP-006 touches stay green: tools/records (cells, refs, terminal copyFrom, navmesh
// carry-over, next-free; WP-141 fixtures), tools/pc (sktr_log.py reads the retail "[hh:mm:ss]" log form), the WP-005 run
// driver (wp006_runs.py imports its helpers) and the WP-006 run driver. Each runs with unittest discover through the repo
// venv on bor (lib.mjs py()); prints PY TESTS OK records=<n> pc=<n> wp005=<n> wp006=<n>.
import { py, finish, fromRoot } from "../wp-005/lib.mjs";

const suites = [["records", fromRoot("tools", "records", "tests")], ["pc", fromRoot("tools", "pc", "tests")],
  ["wp005", fromRoot("tests", "gates", "WP-005", "bor")], ["wp006", fromRoot("tests", "gates", "WP-006", "bor")]];
const problems = [], counts = [];
for (const [name, dir] of suites) {
  const r = py(["-m", "unittest", "discover", "-s", dir, "-t", dir], { timeout: 600000 });
  const m = r.err.match(/^Ran (\d+) tests? in/m);
  const ok = r.code === 0 && /^OK\b/m.test(r.err);
  counts.push(`${name}=${m ? m[1] : "?"}`);
  if (!ok) problems.push(`${name}: ${r.err.trim().split(/\r?\n/).slice(-3).join(" | ")}`);
}
finish(problems, "PY TESTS OK " + counts.join(" "));
