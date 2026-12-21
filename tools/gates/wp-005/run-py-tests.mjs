// leaf-wp-005.1 G15: the Python suites WP-005 touches stay green: tools/records (planner FormID blocks, PE-1),
// tools/pc (the game loop the runs use) and the WP-005 run driver (tests/gates/WP-005/bor). Each runs with
// unittest discover through the repo venv on bor (lib.mjs py()).
// Wave-2 integration (2026-12-21): the gate pinned records=153 pc=123 wp005=17, and every wave-2 branch that adds a
// records test broke it (the same finding as WP-006 b21 fix 5, tools/gates/wp-006/run-py-tests.mjs). Now, per suite,
// two independent measurements: "collected" (a separate Python process lists the test ids with the unittest loader,
// nothing run) and "ran" ("Ran <n> tests" of unittest discover, ending OK). A suite passes when it ran OK, ran equals
// collected, no module failed to import (unittest.loader._FailedTest) and ran is at least its floor (the counts pinned
// before: records 153, pc 123, wp005 17; a suite may grow, never shrink below them). Prints the measured counts, then
//   PY TESTS OK floors=records>=153,pc>=123,wp005>=17 ran=collected
//   --control: a floor one above the measured records count must be flagged; prints PY TESTS CONTROL FLAGGED E_FLOOR
import { py, finish, fromRoot } from "./lib.mjs";

const FLOORS = { records: 153, pc: 123, wp005: 17 };
const suites = [["records", fromRoot("tools", "records", "tests")], ["pc", fromRoot("tools", "pc", "tests")], ["wp005", fromRoot("tests", "gates", "WP-005", "bor")]];
const COLLECT = "import sys, unittest\n" +
  "def walk(s):\n" +
  "    for t in s:\n" +
  "        yield from (walk(t) if isinstance(t, unittest.TestSuite) else [t])\n" +
  "d = sys.argv[1]\n" +
  "ids = [t.id() for t in walk(unittest.defaultTestLoader.discover(d, top_level_dir=d))]\n" +
  "print('COLLECTED %d' % len(ids))\n" +
  "for i in ids: print('ID ' + i)\n";

function measure(name, dir, floor) {
  const problems = [];
  const c = py(["-c", COLLECT, dir], { timeout: 600000 });
  const cm = /^COLLECTED (\d+)$/m.exec(c.out);
  const collected = cm ? Number(cm[1]) : NaN;
  if (c.code !== 0 || !cm) problems.push(`E_SUITE: ${name}: collection failed: ${(c.err || c.out).trim().split(/\r?\n/).slice(-2).join(" | ")}`);
  if (/^ID unittest\.loader\._FailedTest\./m.test(c.out)) problems.push(`E_SUITE: ${name}: a module failed to import`);
  const r = py(["-m", "unittest", "discover", "-s", dir, "-t", dir], { timeout: 600000 });
  const rm = /^Ran (\d+) tests? in/m.exec(r.err);
  const ran = rm ? Number(rm[1]) : NaN;
  if (r.code !== 0 || !/^OK\b/m.test(r.err)) problems.push(`E_SUITE: ${name}: ${r.err.trim().split(/\r?\n/).slice(-3).join(" | ")}`);
  if (cm && rm && ran !== collected) problems.push(`E_COUNT: ${name}: ran ${ran} tests, collected ${collected}`);
  if (cm && collected === 0) problems.push(`E_EMPTY: ${name}: no tests collected`);
  if (rm && ran < floor) problems.push(`E_FLOOR: ${name}: ran ${ran} tests, floor ${floor}`);
  return { ran, collected, problems };
}

if (process.argv.includes("--control")) {
  const rec = measure("records", suites[0][1], FLOORS.records);
  const over = measure("records", suites[0][1], rec.ran + 1);
  const fails = rec.problems.length ? ["the real records suite fails before the control: " + rec.problems.join("; ")] : [];
  if (!over.problems.some((p) => p.startsWith("E_FLOOR"))) fails.push("control not flagged: E_FLOOR");
  finish(fails, "PY TESTS CONTROL FLAGGED E_FLOOR");
} else {
  const problems = [], counts = [];
  for (const [name, dir] of suites) {
    const m = measure(name, dir, FLOORS[name]);
    counts.push(`${name}=${m.ran}/${m.collected}`);
    problems.push(...m.problems);
  }
  console.log("measured (ran/collected): " + counts.join(" "));
  finish(problems, "PY TESTS OK floors=" + Object.entries(FLOORS).map(([k, v]) => `${k}>=${v}`).join(",") + " ran=collected");
}
