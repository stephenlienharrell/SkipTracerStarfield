// leaf-wp-005.1: the Python suites WP-005 touches stay green: tools/records (planner FormID blocks, PE-1),
// tools/pc (the game loop the runs use) and the WP-005 run driver (tests/gates/WP-005/bor). Each runs with
// unittest discover through the repo venv on bor (lib.mjs py()); prints PY TESTS OK records=<n> pc=<n> wp005=<n>.
import { py, finish, fromRoot } from "./lib.mjs";

const suites = [["records", fromRoot("tools", "records", "tests")], ["pc", fromRoot("tools", "pc", "tests")], ["wp005", fromRoot("tests", "gates", "WP-005", "bor")]];
const problems = [], counts = [];
for (const [name, dir] of suites) {
  const r = py(["-m", "unittest", "discover", "-s", dir, "-t", dir], { timeout: 600000 });
  const m = r.err.match(/^Ran (\d+) tests? in/m);
  const ok = r.code === 0 && /^OK\b/m.test(r.err);
  counts.push(`${name}=${m ? m[1] : "?"}`);
  if (!ok) problems.push(`${name}: ${r.err.trim().split(/\r?\n/).slice(-3).join(" | ")}`);
}
finish(problems, "PY TESTS OK " + counts.join(" "));
